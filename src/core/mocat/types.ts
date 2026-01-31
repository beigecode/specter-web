/**
 * Mocat Wizard Types
 * 
 * Core types for the Privacy Cash wizard flow.
 * These types define the contract between UI and core logic.
 */

import { Keypair, PublicKey, Transaction } from '@solana/web3.js';

// ============================================================================
// Wizard State Types
// ============================================================================

export type WizardStep = 
  | 'connect' 
  | 'quote' 
  | 'shield' 
  | 'deployer' 
  | 'unshield' 
  | 'pumpfun' 
  | 'submit' 
  | 'receipt';

export type WizardStepStatus = 'pending' | 'active' | 'complete' | 'error';

export interface WizardStepState {
  step: WizardStep;
  status: WizardStepStatus;
  error?: string;
  data?: unknown;
}

export interface WizardState {
  currentStep: WizardStep;
  steps: Record<WizardStep, WizardStepState>;
  busy: boolean;
  progress: number;
  error?: string;
  receipts: WizardReceipts;
}

export interface WizardReceipts {
  quote?: QuoteReceipt;
  funding?: FundingReceipt;
  shield?: ShieldReceipt;
  deployer?: DeployerReceipt;
  unshield?: UnshieldReceipt;
  pumpfun?: PumpfunReceipt;
  submit?: SubmitReceipt;
}

// ============================================================================
// Funding Receipt (Main Wallet -> Shield Wallet)
// ============================================================================

export interface FundingReceipt {
  signature: string;
  fromWallet: string;
  toShieldWallet: string;
  amountLamports: string;
  createdAt: number;
}

// ============================================================================
// Shield / Unshield Types (Privacy Cash)
// ============================================================================

export interface ShieldReceipt {
  depositSignature: string;
  commitment: string;
  noteId: string;
  amountLamports: string;
  createdAt: number;
}

export interface UnshieldReceipt {
  withdrawSignature: string;
  to: string;
  amountLamports: string;
  status: 'confirmed' | 'pending';
  createdAt: number;
}

// ============================================================================
// Note Vault Types (Client-side persistence)
// ============================================================================

export interface NoteRecord {
  noteId: string;
  commitment: string;
  amount: number; // lamports
  blinding?: string;
  index?: number;
  depositSig: string;
  withdrawSig?: string;
  network: 'mainnet-beta' | 'devnet' | 'testnet';
  createdAt: number;
  updatedAt?: number;
  status: 'pending' | 'confirmed' | 'spent' | 'error';
  errorMessage?: string;
}

export interface NoteVaultSummary {
  total: number;
  available: number;
  pending: number;
  spent: number;
  noteCount: number;
}

// ============================================================================
// Quote Types (Jupiter)
// ============================================================================

export interface QuoteReceipt {
  inputMint: string;
  outputMint: string;
  inputAmount: string;
  outputAmount: string;
  priceImpact: string;
  slippageBps: number;
  skipSwap: boolean;
  timestamp: number;
}

export interface JupiterQuote {
  inputMint: string;
  inAmount: string;
  outputMint: string;
  outAmount: string;
  otherAmountThreshold: string;
  swapMode: string;
  slippageBps: number;
  platformFee: { amount: string; feeBps: number } | null;
  priceImpactPct: string;
  routePlan: unknown[];
  contextSlot: number;
  timeTaken: number;
}

// ============================================================================
// Deployer Wallet Types
// ============================================================================

export interface DeployerReceipt {
  publicKey: string;
  createdAt: number;
}

export interface DeployerWalletExport {
  publicKey: string;
  privateKeyBase58: string;
  privateKeyJSON: string;
  instructions: string;
  createdAt: number;
}

// ============================================================================
// Pump.fun Types
// ============================================================================

export interface TokenMetadata {
  name: string;
  symbol: string;
  description?: string;
  imageUrl?: string;
  twitter?: string;
  telegram?: string;
  website?: string;
}

export interface PumpfunReceipt {
  mintAddress: string;
  mintSecretKey: number[]; // Mint keypair secret key for signing
  transactionBase64: string;
  createdAt: number;
}

export interface CreateTokenParams {
  name: string;
  symbol: string;
  uri: string;
  decimals?: number;
}

// ============================================================================
// Transaction Submission Types
// ============================================================================

export interface SubmitReceipt {
  signature: string;
  method: 'direct' | 'jito';
  bundleId?: string;
  mintAddress: string;
  status: 'confirmed' | 'pending';
  createdAt: number;
}

export interface JitoBundleResult {
  bundleId: string;
  status: string;
}

// ============================================================================
// Wallet Types
// ============================================================================

export interface WalletAdapter {
  publicKey: PublicKey | null;
  connected: boolean;
  connecting: boolean;
  signTransaction?: <T extends Transaction>(tx: T) => Promise<T>;
  signAllTransactions?: <T extends Transaction>(txs: T[]) => Promise<T[]>;
  signMessage?: (message: Uint8Array) => Promise<Uint8Array>;
}

// ============================================================================
// Config Types
// ============================================================================

export interface MocatConfig {
  cluster: 'mainnet-beta' | 'devnet' | 'testnet';
  rpcEndpoint: string;
  jitoEndpoint?: string;
  defaultShieldAmount: number; // in SOL
  minDeployerBalance: number; // in SOL
  privacyCashTxFeeBuffer?: number; // in SOL - fee buffer for ZK transactions
  protocolFeeBps: number;
  gasWalletPublicKey?: string;
}

// ============================================================================
// Event Types (for progress callbacks)
// ============================================================================

export type ProgressCallback = (progress: number) => void;

export interface WizardEvents {
  onStepChange?: (step: WizardStep) => void;
  onProgress?: ProgressCallback;
  onError?: (error: Error) => void;
  onComplete?: (receipts: WizardReceipts) => void;
}
