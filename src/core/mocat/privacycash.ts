/**
 * Privacy Cash Engine - Production Version
 * 
 * Provides a clean API for depositing and withdrawing from the Privacy Cash
 * shielded pool. This breaks the transaction graph between the funding source
 * and the deployer wallet.
 * 
 * ARCHITECTURE:
 * 1. User connects their main wallet (has SOL)
 * 2. A "shield wallet" is created (ephemeral keypair with full access)
 * 3. User transfers SOL: Main Wallet → Shield Wallet
 * 4. Shield Wallet deposits to Privacy Cash (server-side with SDK)
 * 5. Privacy Cash withdraws to Deployer (ZK proof, no visible link)
 * 
 * The Privacy Cash SDK runs server-side (Node.js only) because it requires
 * full keypair access and uses node-localstorage.
 */

'use client';

import { 
  Connection, 
  PublicKey, 
  Transaction,
  SystemProgram,
  Keypair,
  LAMPORTS_PER_SOL,
} from '@solana/web3.js';
import type { ShieldReceipt, UnshieldReceipt, FundingReceipt, ProgressCallback } from './types';
import { config, calculateProtocolFee, calculateNetAmount } from './config';
import { logger } from './logger';

const MODULE = 'PrivacyCash';

// ============================================================================
// Privacy Cash Engine Class
// ============================================================================

export class PrivacyCashEngine {
  private connection: Connection;
  private mainWallet: { 
    publicKey: PublicKey; 
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    sendTransaction?: (tx: Transaction, connection: Connection) => Promise<string>;
  };
  private shieldWallet: Keypair | null = null;
  private deployerWallet: Keypair | null = null;
  private cluster: 'mainnet-beta' | 'devnet';

  constructor(args: {
    connection: Connection;
    wallet: {
      publicKey: PublicKey;
      signTransaction: (tx: Transaction) => Promise<Transaction>;
      sendTransaction?: (tx: Transaction, connection: Connection) => Promise<string>;
    };
    cluster?: 'mainnet-beta' | 'devnet';
  }) {
    this.connection = args.connection;
    this.mainWallet = args.wallet;
    this.cluster = args.cluster || 'mainnet-beta';

    logger.banner('Privacy Cash Engine Initialized', {
      'Cluster': this.cluster,
      'Main Wallet': args.wallet.publicKey.toBase58(),
      'RPC Endpoint': this.connection.rpcEndpoint,
    });
  }

  /**
   * Set the shield wallet (intermediate wallet for privacy)
   */
  setShieldWallet(keypair: Keypair): void {
    this.shieldWallet = keypair;
    logger.wallet('Shield wallet set', keypair.publicKey.toBase58());
  }

  /**
   * Set the deployer wallet (receives unshielded funds)
   */
  setDeployerWallet(keypair: Keypair): void {
    this.deployerWallet = keypair;
    logger.wallet('Deployer wallet set', keypair.publicKey.toBase58());
  }

  /**
   * Get balances for all wallets
   */
  async getBalances(): Promise<{
    mainWallet: number;
    shieldWallet: number;
    deployerWallet: number;
  }> {
    logger.debug(MODULE, 'Fetching wallet balances...');
    
    const [mainBalance, shieldBalance, deployerBalance] = await Promise.all([
      this.connection.getBalance(this.mainWallet.publicKey),
      this.shieldWallet ? this.connection.getBalance(this.shieldWallet.publicKey) : Promise.resolve(0),
      this.deployerWallet ? this.connection.getBalance(this.deployerWallet.publicKey) : Promise.resolve(0),
    ]);

    const balances = {
      mainWallet: mainBalance,
      shieldWallet: shieldBalance,
      deployerWallet: deployerBalance,
    };

    logger.info(MODULE, 'Wallet balances retrieved', {
      mainWallet: `${mainBalance / LAMPORTS_PER_SOL} SOL`,
      shieldWallet: `${shieldBalance / LAMPORTS_PER_SOL} SOL`,
      deployerWallet: `${deployerBalance / LAMPORTS_PER_SOL} SOL`,
    });

    return balances;
  }

  /**
   * Step 1: Fund the shield wallet from main wallet
   * 
   * This is a visible on-chain transfer, but the shield wallet is disposable.
   * The link breaks at the Privacy Cash pool.
   */
  async fundShieldWallet(args: {
    amountLamports: bigint;
    onProgress?: ProgressCallback;
  }): Promise<FundingReceipt> {
    const { amountLamports, onProgress } = args;
    const amountSol = Number(amountLamports) / LAMPORTS_PER_SOL;

    logger.group('Fund Shield Wallet');
    logger.info(MODULE, `Starting transfer of ${amountSol} SOL to shield wallet`);

    if (!this.shieldWallet) {
      logger.error(MODULE, 'Shield wallet not set');
      logger.groupEnd();
      throw new Error('Shield wallet not set. Call setShieldWallet first.');
    }

    logger.debug(MODULE, 'Transfer details', {
      amount: `${amountSol} SOL`,
      amountLamports: amountLamports.toString(),
      from: this.mainWallet.publicKey.toBase58(),
      to: this.shieldWallet.publicKey.toBase58(),
    });

    onProgress?.(10);

    // Check main wallet balance
    logger.debug(MODULE, 'Checking main wallet balance...');
    const balance = await this.connection.getBalance(this.mainWallet.publicKey);
    const required = Number(amountLamports) + 10000; // Buffer for tx fee

    logger.info(MODULE, 'Balance check', {
      available: `${balance / LAMPORTS_PER_SOL} SOL`,
      required: `${required / LAMPORTS_PER_SOL} SOL`,
      sufficient: balance >= required,
    });

    if (balance < required) {
      const error = `Insufficient balance. Need: ${required / LAMPORTS_PER_SOL} SOL, Have: ${balance / LAMPORTS_PER_SOL} SOL`;
      logger.error(MODULE, error);
      logger.groupEnd();
      throw new Error(error);
    }

    onProgress?.(20);

    // Build transfer transaction
    logger.debug(MODULE, 'Building transfer transaction...');
    const tx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: this.mainWallet.publicKey,
        toPubkey: this.shieldWallet.publicKey,
        lamports: amountLamports,
      })
    );

    // Get recent blockhash
    logger.debug(MODULE, 'Fetching recent blockhash...');
    const { blockhash, lastValidBlockHeight } = await this.connection.getLatestBlockhash();
    tx.recentBlockhash = blockhash;
    tx.feePayer = this.mainWallet.publicKey;

    logger.debug(MODULE, 'Transaction prepared', {
      blockhash: blockhash.slice(0, 20) + '...',
      lastValidBlockHeight,
    });

    onProgress?.(40);

    // Sign with main wallet (wallet adapter)
    logger.info(MODULE, 'Requesting wallet signature...');
    const signedTx = await this.mainWallet.signTransaction(tx);
    logger.success(MODULE, 'Transaction signed by wallet');

    onProgress?.(60);

    // Send transaction
    logger.info(MODULE, 'Broadcasting transaction...');
    const signature = await this.connection.sendRawTransaction(signedTx.serialize());
    logger.tx('Transaction broadcast', signature);

    onProgress?.(80);

    // Confirm
    logger.info(MODULE, 'Waiting for confirmation...');
    const confirmation = await this.connection.confirmTransaction({
      signature,
      blockhash,
      lastValidBlockHeight,
    });

    if (confirmation.value.err) {
      logger.error(MODULE, 'Transaction failed', confirmation.value.err);
      logger.groupEnd();
      throw new Error(`Transaction failed: ${JSON.stringify(confirmation.value.err)}`);
    }

    onProgress?.(100);
    logger.success(MODULE, `Shield wallet funded successfully!`, {
      signature,
      amount: `${amountSol} SOL`,
      explorerUrl: `https://solscan.io/tx/${signature}`,
    });
    logger.groupEnd();

    return {
      signature,
      fromWallet: this.mainWallet.publicKey.toBase58(),
      toShieldWallet: this.shieldWallet.publicKey.toBase58(),
      amountLamports: amountLamports.toString(),
      createdAt: Date.now(),
    };
  }

  /**
   * Step 2: Shield (deposit) from shield wallet to Privacy Cash pool
   * 
   * This is done server-side using the Privacy Cash SDK because:
   * - The SDK requires full keypair access
   * - The SDK uses node-localstorage for UTXO management
   */
  async shield(args: {
    amountLamports: bigint;
    onProgress?: ProgressCallback;
  }): Promise<ShieldReceipt> {
    const { amountLamports, onProgress } = args;
    const amountSol = Number(amountLamports) / LAMPORTS_PER_SOL;

    logger.group('Shield (Deposit to Privacy Pool)');
    logger.info(MODULE, `Starting shield operation for ${amountSol} SOL`);

    if (!this.shieldWallet) {
      logger.error(MODULE, 'Shield wallet not set');
      logger.groupEnd();
      throw new Error('Shield wallet not set');
    }

    onProgress?.(10);

    // Check shield wallet balance first
    logger.debug(MODULE, 'Checking shield wallet balance...');
    const balance = await this.connection.getBalance(this.shieldWallet.publicKey);
    
    // Reserve for transaction fees + rent exemption
    // Privacy Cash deposit is a complex ZK transaction that requires:
    // - Rent-exempt minimum: ~890,880 lamports (0.00089 SOL)
    // - Transaction fees: ~5,000-10,000 lamports per signature (multiple signatures)
    // - Compute unit fees: variable
    // - Safety buffer for indexer simulation differences
    // Based on error "insufficient funds for rent", we need more buffer
    const TX_FEE_BUFFER = 5_000_000; // 0.005 SOL for fees + rent + safety
    
    // Calculate the actual amount we can deposit based on current balance
    const maxDepositable = balance - TX_FEE_BUFFER;
    
    if (maxDepositable <= 0) {
      const error = `Shield wallet insufficient. Have: ${balance / LAMPORTS_PER_SOL} SOL, need at least ${TX_FEE_BUFFER / LAMPORTS_PER_SOL} SOL for fees`;
      logger.error(MODULE, error);
      logger.groupEnd();
      throw new Error(error);
    }

    // Use the lesser of requested amount or max depositable
    const actualDepositAmount = Math.min(Number(amountLamports), maxDepositable);
    
    // Calculate protocol fee on the actual deposit amount
    const protocolFee = calculateProtocolFee(actualDepositAmount);
    const netAmount = calculateNetAmount(actualDepositAmount);

    logger.info(MODULE, 'Deposit calculation', {
      shieldWalletBalance: `${balance / LAMPORTS_PER_SOL} SOL`,
      txFeeBuffer: `${TX_FEE_BUFFER / LAMPORTS_PER_SOL} SOL`,
      maxDepositable: `${maxDepositable / LAMPORTS_PER_SOL} SOL`,
      requestedAmount: `${amountSol} SOL`,
      actualDeposit: `${actualDepositAmount / LAMPORTS_PER_SOL} SOL`,
      protocolFee: `${protocolFee / LAMPORTS_PER_SOL} SOL (${config.protocolFeeBps / 100}%)`,
      netAfterFee: `${netAmount / LAMPORTS_PER_SOL} SOL`,
    });

    onProgress?.(20);

    // Call server-side API that uses the Privacy Cash SDK
    logger.api('/api/privacycash/deposit', 'request', {
      lamports: netAmount,
      cluster: this.cluster,
      shieldWallet: this.shieldWallet.publicKey.toBase58(),
    });

    const response = await fetch('/api/privacycash/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerSecretKey: Array.from(this.shieldWallet.secretKey),
        lamports: netAmount,
        cluster: this.cluster,
      }),
    });

    onProgress?.(70);

    const responseData = await response.json().catch(() => ({ error: 'Failed to parse response' }));
    
    if (!response.ok) {
      logger.api('/api/privacycash/deposit', 'error', {
        status: response.status,
        error: responseData,
      });
      logger.error(MODULE, 'Privacy Cash deposit failed', responseData);
      logger.groupEnd();
      throw new Error(responseData.message || responseData.details || responseData.error || 'Privacy Cash deposit failed');
    }

    logger.api('/api/privacycash/deposit', 'response', responseData);

    onProgress?.(100);

    // Extract signature - SDK may return undefined, so we use the generated one from API
    const depositSignature = responseData.signature || `deposit-${Date.now()}`;
    
    // Generate commitment ID for tracking
    const commitment = responseData.commitment || 
                       this.generateCommitmentId(depositSignature, netAmount);

    logger.success(MODULE, 'Shield operation complete!', {
      signature: depositSignature,
      commitment,
      noteIndex: responseData.noteIndex,
      amount: `${netAmount / LAMPORTS_PER_SOL} SOL`,
      explorerUrl: depositSignature.startsWith('deposit-') 
        ? 'N/A (internal tracking ID)' 
        : `https://solscan.io/tx/${depositSignature}`,
    });
    logger.groupEnd();

    return {
      depositSignature,
      commitment,
      noteId: commitment,
      amountLamports: netAmount.toString(),
      createdAt: Date.now(),
    };
  }

  /**
   * Step 3: Unshield (withdraw) from Privacy Cash pool to deployer
   * 
   * This uses ZK proofs to prove ownership without revealing the source.
   * The deployer wallet appears to receive funds "from nowhere" in the graph.
   */
  async unshield(args: {
    amountLamports: bigint;
    onProgress?: ProgressCallback;
  }): Promise<UnshieldReceipt> {
    const { amountLamports, onProgress } = args;
    const amountSol = Number(amountLamports) / LAMPORTS_PER_SOL;

    logger.group('Unshield (Withdraw from Privacy Pool)');
    logger.info(MODULE, `Starting unshield operation for ${amountSol} SOL`);

    if (!this.shieldWallet) {
      logger.error(MODULE, 'Shield wallet not set');
      logger.groupEnd();
      throw new Error('Shield wallet not set');
    }
    if (!this.deployerWallet) {
      logger.error(MODULE, 'Deployer wallet not set');
      logger.groupEnd();
      throw new Error('Deployer wallet not set');
    }

    logger.debug(MODULE, 'Unshield details', {
      amount: `${amountSol} SOL`,
      recipient: this.deployerWallet.publicKey.toBase58(),
    });

    onProgress?.(10);

    // Call server-side API for withdrawal
    logger.api('/api/privacycash/withdraw', 'request', {
      lamports: Number(amountLamports),
      recipientAddress: this.deployerWallet.publicKey.toBase58(),
      cluster: this.cluster,
    });

    logger.info(MODULE, 'Generating ZK proof (this may take a moment)...');

    const response = await fetch('/api/privacycash/withdraw', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerSecretKey: Array.from(this.shieldWallet.secretKey),
        lamports: Number(amountLamports),
        recipientAddress: this.deployerWallet.publicKey.toBase58(),
        cluster: this.cluster,
      }),
    });

    onProgress?.(70);

    const responseData = await response.json().catch(() => ({ error: 'Failed to parse response' }));

    if (!response.ok) {
      logger.api('/api/privacycash/withdraw', 'error', {
        status: response.status,
        error: responseData,
      });
      logger.error(MODULE, 'Privacy Cash withdraw failed', responseData);
      logger.groupEnd();
      throw new Error(responseData.message || responseData.details || responseData.error || 'Privacy Cash withdraw failed');
    }

    logger.api('/api/privacycash/withdraw', 'response', responseData);

    onProgress?.(100);

    logger.success(MODULE, 'Unshield operation complete!', {
      signature: responseData.signature,
      recipient: this.deployerWallet.publicKey.toBase58(),
      amount: `${Number(responseData.lamports || amountLamports) / LAMPORTS_PER_SOL} SOL`,
      explorerUrl: `https://solscan.io/tx/${responseData.signature}`,
    });
    logger.groupEnd();

    return {
      withdrawSignature: responseData.signature,
      to: this.deployerWallet.publicKey.toBase58(),
      amountLamports: (responseData.lamports || amountLamports).toString(),
      status: 'confirmed',
      createdAt: Date.now(),
    };
  }

  /**
   * Get the private balance available for withdrawal
   */
  async getPrivateBalance(): Promise<number> {
    if (!this.shieldWallet) {
      logger.warn(MODULE, 'Cannot get private balance - shield wallet not set');
      return 0;
    }

    logger.debug(MODULE, 'Fetching private balance...');

    try {
      const response = await fetch('/api/privacycash/balance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerSecretKey: Array.from(this.shieldWallet.secretKey),
          cluster: this.cluster,
        }),
      });

      if (!response.ok) {
        logger.warn(MODULE, 'Failed to fetch private balance', { status: response.status });
        return 0;
      }

      const result = await response.json();
      logger.info(MODULE, 'Private balance retrieved', {
        balance: `${(result.balance || 0) / LAMPORTS_PER_SOL} SOL`,
      });
      return result.balance || 0;
    } catch (error) {
      logger.error(MODULE, 'Error fetching private balance', error);
      return 0;
    }
  }

  /**
   * Generate a unique commitment ID for tracking
   */
  private generateCommitmentId(txSig: string, amount: number): string {
    const combined = `${txSig}_${amount}_${Date.now()}`;
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16).padStart(16, '0') + txSig.slice(0, 48);
  }
}

// ============================================================================
// Factory Function
// ============================================================================

export function createPrivacyCashEngine(args: {
  connection: Connection;
  wallet: {
    publicKey: PublicKey;
    signTransaction: (tx: Transaction) => Promise<Transaction>;
    sendTransaction?: (tx: Transaction, connection: Connection) => Promise<string>;
  };
  cluster?: 'mainnet-beta' | 'devnet';
}): PrivacyCashEngine {
  return new PrivacyCashEngine(args);
}
