/**
 * Wizard State Machine
 * 
 * Pure TypeScript state machine for the Mocat wizard flow.
 * UI components should only read state and dispatch actions.
 * All chain logic is delegated to core modules.
 */

'use client';

import { Connection, Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import type {
  WizardStep,
  WizardStepStatus,
  WizardState,
  WizardReceipts,
  WizardEvents,
  QuoteReceipt,
  ShieldReceipt,
  UnshieldReceipt,
  DeployerReceipt,
  PumpfunReceipt,
  SubmitReceipt,
  TokenMetadata,
  ProgressCallback,
  FundingReceipt,
} from './types';
import { config, LAMPORTS_PER_SOL as LSOL, RENT_EXEMPT_MINIMUM, ESTIMATED_TX_FEE } from './config';
import { PrivacyCashEngine, createPrivacyCashEngine } from './privacycash';
import { createEphemeralWallet, getEphemeralWallet, exportWallet, downloadCertificate } from './ephemeral';
import { checkBalance } from './jupiter';
import { prepareTokenCreation, signAndSendCreateTransaction, getPumpfunUrl } from './pumpfun';
import { submitTransaction } from './jito';
import { logger } from './logger';

const MODULE = 'WizardMachine';

// ============================================================================
// Step Definitions
// ============================================================================

const STEPS: WizardStep[] = [
  'connect',
  'quote',
  'shield',
  'deployer',
  'unshield',
  'pumpfun',
  'submit',
  'receipt',
];

const STEP_LABELS: Record<WizardStep, string> = {
  connect: 'Connect Wallet',
  quote: 'Check Balance',
  shield: 'Shield SOL',
  deployer: 'Create Deployer',
  unshield: 'Unshield to Deployer',
  pumpfun: 'Build Token TX',
  submit: 'Submit Transaction',
  receipt: 'Receipt',
};

// ============================================================================
// Initial State
// ============================================================================

function createInitialSteps(): Record<WizardStep, { step: WizardStep; status: WizardStepStatus; error?: string; data?: unknown }> {
  return {
    connect: { step: 'connect', status: 'pending' },
    quote: { step: 'quote', status: 'pending' },
    shield: { step: 'shield', status: 'pending' },
    deployer: { step: 'deployer', status: 'pending' },
    unshield: { step: 'unshield', status: 'pending' },
    pumpfun: { step: 'pumpfun', status: 'pending' },
    submit: { step: 'submit', status: 'pending' },
    receipt: { step: 'receipt', status: 'pending' },
  };
}

export function createInitialState(): WizardState {
  return {
    currentStep: 'connect',
    steps: createInitialSteps(),
    busy: false,
    progress: 0,
    receipts: {},
  };
}

// ============================================================================
// Wizard Machine Class
// ============================================================================

export class WizardMachine {
  private state: WizardState;
  private events: WizardEvents;
  private listeners: Set<(state: WizardState) => void>;
  
  // Dependencies
  private connection: Connection | null = null;
  private walletPublicKey: PublicKey | null = null;
  private signTransaction: ((tx: any) => Promise<any>) | null = null;
  private privacyCashEngine: PrivacyCashEngine | null = null;
  
  // Keypairs for privacy flow
  private shieldWalletKeypair: Keypair | null = null;  // Intermediate wallet for privacy
  private deployerKeypair: Keypair | null = null;       // Token deployer wallet
  private mintKeypair: Keypair | null = null;           // Token mint keypair
  
  // Config
  private shieldAmount = config.defaultShieldAmount;
  private tokenMetadata: TokenMetadata | null = null;
  private imageFile: File | null = null;

  constructor(events: WizardEvents = {}) {
    this.state = createInitialState();
    this.events = events;
    this.listeners = new Set();
  }

  // ============================================================================
  // State Management
  // ============================================================================

  getState(): WizardState {
    return { ...this.state };
  }

  subscribe(listener: (state: WizardState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    this.listeners.forEach(listener => listener(this.getState()));
  }

  private updateState(partial: Partial<WizardState>): void {
    this.state = { ...this.state, ...partial };
    this.emit();
  }

  private updateStep(step: WizardStep, update: Partial<{ status: WizardStepStatus; error?: string; data?: unknown }>): void {
    this.state = {
      ...this.state,
      steps: {
        ...this.state.steps,
        [step]: { ...this.state.steps[step], ...update },
      },
    };
    this.emit();
  }

  private setProgress(progress: number): void {
    this.state = { ...this.state, progress };
    this.events.onProgress?.(progress);
    this.emit();
  }

  private goToStep(step: WizardStep): void {
    this.state = { ...this.state, currentStep: step };
    this.events.onStepChange?.(step);
    this.emit();
  }

  // ============================================================================
  // Configuration
  // ============================================================================

  setConnection(connection: Connection): void {
    this.connection = connection;
  }

  setWallet(publicKey: PublicKey, signTransaction: (tx: any) => Promise<any>): void {
    this.walletPublicKey = publicKey;
    this.signTransaction = signTransaction;
    
    // Try to load any persisted wallets for this main wallet
    this.loadPersistedShieldWallet();
    this.loadPersistedDeployerWallet();
  }

  setShieldAmount(amount: number): void {
    this.shieldAmount = amount;
  }

  setTokenMetadata(metadata: TokenMetadata, imageFile?: File): void {
    this.tokenMetadata = metadata;
    this.imageFile = imageFile || null;
  }

  // ============================================================================
  // Step Handlers
  // ============================================================================

  /**
   * Step 1: Connect Wallet
   */
  async handleConnect(): Promise<void> {
    if (!this.walletPublicKey || !this.connection) {
      throw new Error('Wallet not connected');
    }

    this.updateStep('connect', { status: 'complete' });
    this.goToStep('quote');
  }

  /**
   * Step 2: Check Balance / Get Quote
   */
  async handleQuote(): Promise<void> {
    if (!this.walletPublicKey || !this.connection) {
      throw new Error('Wallet not connected');
    }

    this.updateStep('quote', { status: 'active' });
    this.updateState({ busy: true });

    try {
      const balance = await this.connection.getBalance(this.walletPublicKey);
      const amountLamports = Math.floor(this.shieldAmount * LSOL);
      const totalRequired = amountLamports + RENT_EXEMPT_MINIMUM + ESTIMATED_TX_FEE;

      const quoteReceipt: QuoteReceipt = await checkBalance({
        balance,
        requiredAmountLamports: totalRequired,
      });

      if (!quoteReceipt.skipSwap) {
        // Insufficient balance
        const errorMsg = `Insufficient SOL balance. Have: ${(balance / LSOL).toFixed(4)} SOL, Need: ~${(totalRequired / LSOL).toFixed(4)} SOL`;
        this.updateStep('quote', { status: 'error', error: errorMsg });
        throw new Error(errorMsg);
      }

      this.updateState({
        receipts: { ...this.state.receipts, quote: quoteReceipt },
        busy: false,
      });
      this.updateStep('quote', { status: 'complete' });
      this.goToStep('shield');

    } catch (error: unknown) {
      this.updateState({ busy: false, error: error instanceof Error ? error.message : String(error) });
      this.updateStep('quote', { status: 'error', error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  /**
   * Step 3: Shield SOL into Privacy Cash
   * 
   * PRODUCTION FLOW:
   * 1. Create shield wallet (ephemeral keypair for SDK access)
   * 2. Create deployer wallet (will receive unshielded funds)
   * 3. Fund shield wallet from main wallet (user signs)
   * 4. Shield wallet deposits to Privacy Cash (SDK server-side)
   * 
   * The main wallet -> shield wallet transfer is visible, but the
   * Privacy Cash pool breaks the graph connection.
   */
  async handleShield(): Promise<void> {
    logger.banner('SHIELD STEP STARTED', {
      'Shield Amount': `${this.shieldAmount} SOL`,
      'Main Wallet': this.walletPublicKey?.toBase58() || 'Not connected',
      'Connection Ready': !!this.connection,
    });

    if (!this.walletPublicKey || !this.connection || !this.signTransaction) {
      logger.error(MODULE, 'Wallet not ready for shield operation');
      throw new Error('Wallet not ready');
    }

    this.updateStep('shield', { status: 'active' });
    this.updateState({ busy: true, progress: 0, error: undefined });
    logger.step('shield', 'active');

    try {
      // Step 1: Create shield wallet (intermediate for Privacy Cash SDK)
      if (!this.shieldWalletKeypair) {
        logger.info(MODULE, 'Creating new shield wallet...');
        this.shieldWalletKeypair = createEphemeralWallet();
        logger.wallet('Shield wallet created', this.shieldWalletKeypair.publicKey.toBase58());
        
        // IMPORTANT: Persist shield wallet immediately for recovery
        this.persistShieldWallet();
        logger.success(MODULE, 'Shield wallet persisted to localStorage for recovery');
      } else {
        logger.info(MODULE, 'Using existing shield wallet', {
          address: this.shieldWalletKeypair.publicKey.toBase58(),
        });
      }

      // Step 2: Create deployer wallet (receives unshielded funds)
      if (!this.deployerKeypair) {
        logger.info(MODULE, 'Creating new deployer wallet...');
        this.deployerKeypair = createEphemeralWallet();
        logger.wallet('Deployer wallet created', this.deployerKeypair.publicKey.toBase58());
        
        // CRITICAL: Persist deployer wallet IMMEDIATELY after creation
        // This ensures funds can be recovered even if the wizard crashes
        this.persistDeployerWallet();
        
        this.updateStep('deployer', { status: 'complete' });
        this.updateState({
          receipts: {
            ...this.state.receipts,
            deployer: {
              publicKey: this.deployerKeypair.publicKey.toBase58(),
              createdAt: Date.now(),
            },
          },
        });
      } else {
        logger.info(MODULE, 'Using existing deployer wallet', {
          address: this.deployerKeypair.publicKey.toBase58(),
        });
      }

      this.setProgress(10);

      // Step 3: Initialize Privacy Cash engine
      logger.info(MODULE, 'Initializing Privacy Cash engine...');
      this.privacyCashEngine = createPrivacyCashEngine({
        connection: this.connection,
        wallet: {
          publicKey: this.walletPublicKey,
          signTransaction: this.signTransaction,
        },
      });
      this.privacyCashEngine.setShieldWallet(this.shieldWalletKeypair);
      this.privacyCashEngine.setDeployerWallet(this.deployerKeypair);

      const amountLamports = BigInt(Math.floor(this.shieldAmount * LSOL));
      logger.info(MODULE, 'Shield parameters calculated', {
        amountSOL: this.shieldAmount,
        amountLamports: amountLamports.toString(),
      });

      this.setProgress(15);

      // Step 4: Fund shield wallet from main wallet
      logger.group('Step 4: Fund Shield Wallet');
      logger.info(MODULE, `Initiating transfer of ${this.shieldAmount} SOL to shield wallet...`);
      
      const fundingReceipt = await this.privacyCashEngine.fundShieldWallet({
        amountLamports,
        onProgress: (p) => {
          logger.debug(MODULE, `Funding progress: ${Math.round(15 + p * 0.35)}%`);
          this.setProgress(15 + p * 0.35);
        },
      });

      this.updateState({
        receipts: { ...this.state.receipts, funding: fundingReceipt },
      });

      logger.success(MODULE, 'Shield wallet funded!', {
        signature: fundingReceipt.signature,
        amount: `${this.shieldAmount} SOL`,
      });
      logger.groupEnd();

      this.setProgress(50);

      // Step 5: Shield from shield wallet to Privacy Cash pool
      logger.group('Step 5: Deposit to Privacy Cash Pool');
      logger.info(MODULE, 'Starting Privacy Cash deposit (this calls the SDK server-side)...');
      
      const shieldReceipt = await this.privacyCashEngine.shield({
        amountLamports,
        onProgress: (p) => {
          logger.debug(MODULE, `Shield progress: ${Math.round(50 + p * 0.5)}%`);
          this.setProgress(50 + p * 0.5);
        },
      });

      logger.success(MODULE, 'Privacy Cash deposit complete!', {
        signature: shieldReceipt.depositSignature,
        commitment: shieldReceipt.commitment,
        noteId: shieldReceipt.noteId,
      });
      logger.groupEnd();

      this.updateState({
        receipts: { ...this.state.receipts, shield: shieldReceipt },
        busy: false,
        progress: 100,
      });
      this.updateStep('shield', { status: 'complete' });
      logger.step('shield', 'complete');
      
      logger.banner('SHIELD STEP COMPLETE', {
        'Funding TX': fundingReceipt.signature ? fundingReceipt.signature.slice(0, 20) + '...' : 'Confirmed',
        'Shield TX': shieldReceipt.depositSignature ? shieldReceipt.depositSignature.slice(0, 20) + '...' : 'Confirmed',
        'Amount': `${this.shieldAmount} SOL`,
      });
      
      this.goToStep('unshield');

    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error(MODULE, 'Shield operation FAILED', {
        error: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
        shieldWallet: this.shieldWalletKeypair?.publicKey.toBase58(),
        deployerWallet: this.deployerKeypair?.publicKey.toBase58(),
      });
      logger.warn(MODULE, 'Recovery: Use /recover page to retrieve funds from shield wallet');
      
      this.updateState({ busy: false, error: errorMessage });
      this.updateStep('shield', { status: 'error', error: errorMessage });
      throw error;
    }
  }

  /**
   * Step 4: Create Deployer (usually done in shield step)
   */
  async handleCreateDeployer(): Promise<void> {
    try {
      if (!this.deployerKeypair) {
        this.deployerKeypair = createEphemeralWallet();
        
        // CRITICAL: Persist deployer wallet IMMEDIATELY after creation
        this.persistDeployerWallet();
      }

      const deployerReceipt: DeployerReceipt = {
        publicKey: this.deployerKeypair.publicKey.toBase58(),
        createdAt: Date.now(),
      };

      this.updateState({
        receipts: { ...this.state.receipts, deployer: deployerReceipt },
      });
      this.updateStep('deployer', { status: 'complete' });
      this.goToStep('unshield');

    } catch (error: unknown) {
      this.updateStep('deployer', { status: 'error', error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  /**
   * Step 5: Unshield from Privacy Cash to Deployer
   * 
   * This uses ZK proofs to withdraw from the privacy pool to the deployer.
   * The deployer wallet appears to receive funds "from nowhere" in blockchain explorers.
   * 
   * ZK proof generation can take 30-60+ seconds.
   */
  async handleUnshield(): Promise<void> {
    logger.banner('UNSHIELD STEP STARTED', {
      'Deployer Ready': !!this.deployerKeypair,
      'Engine Ready': !!this.privacyCashEngine,
    });

    if (!this.deployerKeypair || !this.privacyCashEngine) {
      logger.error(MODULE, 'Prerequisites not ready for unshield', {
        deployer: !!this.deployerKeypair,
        engine: !!this.privacyCashEngine,
      });
      throw new Error('Deployer or shield engine not ready');
    }

    const shieldReceipt = this.state.receipts.shield;
    if (!shieldReceipt) {
      logger.error(MODULE, 'Shield receipt missing - cannot unshield');
      throw new Error('Shield receipt missing');
    }

    this.updateStep('unshield', { status: 'active' });
    this.updateState({ busy: true, progress: 0, error: undefined });
    logger.step('unshield', 'active');

    try {
      const amountSol = parseInt(shieldReceipt.amountLamports) / LSOL;
      logger.info(MODULE, 'Unshield parameters', {
        deployer: this.deployerKeypair.publicKey.toBase58(),
        amount: `${amountSol} SOL`,
        amountLamports: shieldReceipt.amountLamports,
        noteId: shieldReceipt.noteId,
      });

      logger.warn(MODULE, 'ZK proof generation starting - this may take 30-60+ seconds...');

      // Unshield entire balance to deployer
      const unshieldReceipt = await this.privacyCashEngine.unshield({
        amountLamports: BigInt(shieldReceipt.amountLamports),
        onProgress: (p) => {
          logger.debug(MODULE, `Unshield progress: ${Math.round(p)}%`);
          this.setProgress(p);
        },
      });

      logger.success(MODULE, 'Unshield complete!', {
        signature: unshieldReceipt.withdrawSignature,
        recipient: unshieldReceipt.to,
        amount: `${parseInt(unshieldReceipt.amountLamports) / LSOL} SOL`,
      });

      this.updateState({
        receipts: { ...this.state.receipts, unshield: unshieldReceipt },
        busy: false,
        progress: 100,
      });
      this.updateStep('unshield', { status: 'complete' });
      logger.step('unshield', 'complete');
      
      logger.banner('UNSHIELD STEP COMPLETE', {
        'Withdraw TX': unshieldReceipt.withdrawSignature ? unshieldReceipt.withdrawSignature.slice(0, 20) + '...' : 'Confirmed',
        'Deployer': this.deployerKeypair?.publicKey.toBase58().slice(0, 12) + '...' || 'N/A',
      });
      
      // Go to pumpfun step to enter token details
      this.goToStep('pumpfun');

    } catch (error: unknown) {
      console.error('[WizardMachine] Unshield error:', error);
      this.updateState({ busy: false, error: error instanceof Error ? error.message : String(error) });
      this.updateStep('unshield', { status: 'error', error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  /**
   * Step 6: Build Pump.fun Create Transaction
   */
  async handlePumpfunBuild(): Promise<void> {
    if (!this.deployerKeypair || !this.tokenMetadata) {
      throw new Error('Deployer or token metadata not ready');
    }

    this.updateStep('pumpfun', { status: 'active' });
    this.updateState({ busy: true });

    try {
      const pumpfunReceipt = await prepareTokenCreation({
        deployerKeypair: this.deployerKeypair,
        metadata: this.tokenMetadata,
        imageFile: this.imageFile || undefined,
      });

      // Mint keypair is now stored in the receipt as mintSecretKey
      // It will be reconstructed when signing the transaction
      logger.info(MODULE, 'Token creation prepared', {
        mint: pumpfunReceipt.mintAddress,
        hasMintKey: !!pumpfunReceipt.mintSecretKey,
      });

      this.updateState({
        receipts: { ...this.state.receipts, pumpfun: pumpfunReceipt },
        busy: false,
      });
      this.updateStep('pumpfun', { status: 'complete' });
      this.goToStep('submit');

    } catch (error: unknown) {
      this.updateState({ busy: false, error: error instanceof Error ? error.message : String(error) });
      this.updateStep('pumpfun', { status: 'error', error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  /**
   * Step 7: Submit Transaction (Jito or direct)
   */
  async handleSubmit(useJito: boolean = true): Promise<void> {
    if (!this.deployerKeypair || !this.connection) {
      throw new Error('Deployer or connection not ready');
    }

    const pumpfunReceipt = this.state.receipts.pumpfun;
    if (!pumpfunReceipt) {
      throw new Error('Pump.fun transaction not built');
    }

    this.updateStep('submit', { status: 'active' });
    this.updateState({ busy: true });

    try {
      // Reconstruct mint keypair from the saved secret key
      const mintKeypair = Keypair.fromSecretKey(Uint8Array.from(pumpfunReceipt.mintSecretKey));
      
      logger.info(MODULE, 'Signing transaction with keypairs', {
        deployer: this.deployerKeypair.publicKey.toBase58(),
        mint: mintKeypair.publicKey.toBase58(),
      });

      // Submit the prepared transaction
      const signature = await signAndSendCreateTransaction({
        transactionBase64: pumpfunReceipt.transactionBase64,
        deployerKeypair: this.deployerKeypair,
        mintKeypair,
        connection: this.connection,
      });

      const submitReceipt: SubmitReceipt = {
        signature,
        method: useJito ? 'jito' : 'direct',
        mintAddress: pumpfunReceipt.mintAddress,
        status: 'confirmed',
        createdAt: Date.now(),
      };

      this.updateState({
        receipts: { ...this.state.receipts, submit: submitReceipt },
        busy: false,
      });
      this.updateStep('submit', { status: 'complete' });
      this.goToStep('receipt');
      this.events.onComplete?.(this.state.receipts);

    } catch (error: unknown) {
      this.updateState({ busy: false, error: error instanceof Error ? error.message : String(error) });
      this.updateStep('submit', { status: 'error', error: error instanceof Error ? error.message : String(error) });
      throw error;
    }
  }

  // ============================================================================
  // Utility Methods
  // ============================================================================

  /**
   * Export deployer wallet
   */
  exportDeployer() {
    if (!this.deployerKeypair) return null;
    return exportWallet(this.deployerKeypair);
  }

  /**
   * Download deployer certificate
   */
  downloadDeployerCertificate() {
    if (!this.deployerKeypair) return;
    downloadCertificate(this.deployerKeypair);
  }

  /**
   * Get all step labels
   */
  getStepLabels(): Record<WizardStep, string> {
    return STEP_LABELS;
  }

  /**
   * Get ordered steps
   */
  getSteps(): WizardStep[] {
    return [...STEPS];
  }

  /**
   * Reset wizard to initial state
   */
  reset(): void {
    this.state = createInitialState();
    this.deployerKeypair = null;
    this.mintKeypair = null;
    this.privacyCashEngine = null;
    this.tokenMetadata = null;
    this.imageFile = null;
    this.emit();
  }

  /**
   * Go to a specific step (for navigation)
   */
  navigateToStep(step: WizardStep): void {
    const currentIndex = STEPS.indexOf(this.state.currentStep);
    const targetIndex = STEPS.indexOf(step);

    // Only allow going back to completed steps
    if (targetIndex <= currentIndex) {
      this.goToStep(step);
    }
  }

  /**
   * Recover funds from Privacy Cash pool back to main wallet
   * Use this if you want to abort and get your funds back
   */
  async recoverToMainWallet(): Promise<string> {
    if (!this.privacyCashEngine || !this.walletPublicKey) {
      throw new Error('Cannot recover: engine or wallet not initialized');
    }

    // Check if we have funds in the pool
    const privateBalance = await this.privacyCashEngine.getPrivateBalance();
    if (privateBalance <= 0) {
      throw new Error('No funds in Privacy Cash pool to recover');
    }

    console.log(`[WizardMachine] Recovering ${privateBalance / LAMPORTS_PER_SOL} SOL to main wallet...`);

    // Withdraw to main wallet instead of deployer
    const response = await fetch('/api/privacycash/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerSecretKey: this.shieldWalletKeypair ? Array.from(this.shieldWalletKeypair.secretKey) : [],
        lamports: privateBalance,
        recipientAddress: this.walletPublicKey.toBase58(),
        cluster: config.cluster,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || 'Recovery failed');
    }

    const result = await response.json();
    console.log(`[WizardMachine] Recovery complete: ${result.signature}`);
    
    return result.signature;
  }

  /**
   * Get the private balance in the Privacy Cash pool
   */
  async getPrivateBalance(): Promise<number> {
    if (!this.privacyCashEngine) {
      return 0;
    }
    return this.privacyCashEngine.getPrivateBalance();
  }

  /**
   * Persist shield wallet to localStorage for recovery
   * Called automatically when shield wallet is created
   */
  private persistShieldWallet(): void {
    if (!this.shieldWalletKeypair || !this.walletPublicKey) return;
    
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    
    try {
      const key = `specter_shield_${this.walletPublicKey.toBase58().slice(0, 8)}_${Date.now()}`;
      const data = {
        publicKey: this.shieldWalletKeypair.publicKey.toBase58(),
        secretKey: Array.from(this.shieldWalletKeypair.secretKey),
        mainWallet: this.walletPublicKey.toBase58(),
        createdAt: Date.now(),
        network: 'mainnet-beta',
      };
      
      localStorage.setItem(key, JSON.stringify(data));
      console.log(`[WizardMachine] Shield wallet persisted to localStorage: ${key}`);
    } catch (error) {
      console.error('[WizardMachine] Failed to persist shield wallet:', error);
    }
  }

  /**
   * Load any previously persisted shield wallet for this main wallet
   */
  loadPersistedShieldWallet(): boolean {
    if (!this.walletPublicKey) return false;
    
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false;
    
    try {
      const prefix = `specter_shield_${this.walletPublicKey.toBase58().slice(0, 8)}`;
      
      // Find all matching keys and get the most recent one
      const keys: { key: string; timestamp: number }[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          const timestamp = parseInt(key.split('_').pop() || '0', 10);
          keys.push({ key, timestamp });
        }
      }
      
      if (keys.length === 0) return false;
      
      // Sort by timestamp descending and get the most recent
      keys.sort((a, b) => b.timestamp - a.timestamp);
      const mostRecent = keys[0];
      
      const data = localStorage.getItem(mostRecent.key);
      if (!data) return false;
      
      const parsed = JSON.parse(data);
      
      // Restore the keypair
      this.shieldWalletKeypair = Keypair.fromSecretKey(Uint8Array.from(parsed.secretKey));
      console.log(`[WizardMachine] Restored shield wallet from localStorage: ${this.shieldWalletKeypair.publicKey.toBase58()}`);
      
      return true;
    } catch (error) {
      console.error('[WizardMachine] Failed to load persisted shield wallet:', error);
      return false;
    }
  }

  /**
   * Export shield wallet keypair for manual recovery
   */
  exportShieldWallet(): { publicKey: string; secretKey: number[] } | null {
    if (!this.shieldWalletKeypair) return null;
    return {
      publicKey: this.shieldWalletKeypair.publicKey.toBase58(),
      secretKey: Array.from(this.shieldWalletKeypair.secretKey),
    };
  }

  /**
   * Clear persisted shield wallets for this main wallet
   * Call after successful completion or if user wants to start fresh
   */
  clearPersistedShieldWallets(): void {
    if (!this.walletPublicKey) return;
    
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    
    try {
      const prefix = `specter_shield_${this.walletPublicKey.toBase58().slice(0, 8)}`;
      const keysToRemove: string[] = [];
      
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          keysToRemove.push(key);
        }
      }
      
      keysToRemove.forEach(key => localStorage.removeItem(key));
      console.log(`[WizardMachine] Cleared ${keysToRemove.length} persisted shield wallets`);
    } catch (error) {
      console.error('[WizardMachine] Failed to clear persisted shield wallets:', error);
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // DEPLOYER WALLET PERSISTENCE
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * CRITICAL: Persist deployer wallet to localStorage BEFORE unshielding
   * This ensures funds can always be recovered even if the wizard crashes
   */
  private persistDeployerWallet(): void {
    if (!this.deployerKeypair || !this.walletPublicKey) return;
    
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return;
    
    try {
      const key = `specter_deployer_${this.walletPublicKey.toBase58().slice(0, 8)}_${Date.now()}`;
      const data = {
        publicKey: this.deployerKeypair.publicKey.toBase58(),
        secretKey: Array.from(this.deployerKeypair.secretKey),
        mainWallet: this.walletPublicKey.toBase58(),
        createdAt: Date.now(),
        network: 'mainnet-beta',
      };
      
      localStorage.setItem(key, JSON.stringify(data));
      logger.success(MODULE, `Deployer wallet persisted to localStorage: ${key}`);
      console.log(`[WizardMachine] ⚠️ CRITICAL: Deployer wallet saved - ${this.deployerKeypair.publicKey.toBase58()}`);
    } catch (error) {
      console.error('[WizardMachine] Failed to persist deployer wallet:', error);
    }
  }

  /**
   * Load any previously persisted deployer wallet for this main wallet
   */
  loadPersistedDeployerWallet(): boolean {
    if (!this.walletPublicKey) return false;
    
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false;
    
    try {
      const prefix = `specter_deployer_${this.walletPublicKey.toBase58().slice(0, 8)}`;
      
      // Find all matching keys and get the most recent one
      const keys: { key: string; timestamp: number }[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(prefix)) {
          const timestamp = parseInt(key.split('_').pop() || '0', 10);
          keys.push({ key, timestamp });
        }
      }
      
      if (keys.length === 0) return false;
      
      // Sort by timestamp descending and get the most recent
      keys.sort((a, b) => b.timestamp - a.timestamp);
      const mostRecent = keys[0];
      
      const data = localStorage.getItem(mostRecent.key);
      if (!data) return false;
      
      const parsed = JSON.parse(data);
      
      // Restore the keypair
      this.deployerKeypair = Keypair.fromSecretKey(Uint8Array.from(parsed.secretKey));
      logger.info(MODULE, `Restored deployer wallet from localStorage: ${this.deployerKeypair.publicKey.toBase58()}`);
      
      return true;
    } catch (error) {
      console.error('[WizardMachine] Failed to load persisted deployer wallet:', error);
      return false;
    }
  }

  /**
   * Export deployer wallet keypair for manual recovery
   */
  exportDeployerKeypair(): { publicKey: string; secretKey: number[] } | null {
    if (!this.deployerKeypair) return null;
    return {
      publicKey: this.deployerKeypair.publicKey.toBase58(),
      secretKey: Array.from(this.deployerKeypair.secretKey),
    };
  }
}

// ============================================================================
// Factory Function
// ============================================================================

export function createWizardMachine(events: WizardEvents = {}): WizardMachine {
  return new WizardMachine(events);
}

// ============================================================================
// React Hook (for convenience)
// ============================================================================

import { useState, useEffect, useMemo, useCallback } from 'react';

export function useWizardMachine(events: WizardEvents = {}) {
  const machine = useMemo(() => createWizardMachine(events), []);
  const [state, setState] = useState<WizardState>(machine.getState());

  useEffect(() => {
    return machine.subscribe(setState);
  }, [machine]);

  return {
    state,
    machine,
    // Convenience accessors
    currentStep: state.currentStep,
    busy: state.busy,
    progress: state.progress,
    error: state.error,
    receipts: state.receipts,
    steps: state.steps,
  };
}
