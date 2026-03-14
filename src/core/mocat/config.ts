/**
 * Mocat Configuration
 * 
 * Central configuration for the Privacy Cash wizard.
 */

import { PublicKey } from '@solana/web3.js';
import type { MocatConfig } from './types';
import { DEFAULT_PUBLIC_SOLANA_RPC, getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';

// Environment-based configuration
const CLUSTER = (process.env.NEXT_PUBLIC_SOLANA_CLUSTER || 'mainnet-beta') as MocatConfig['cluster'];
const RPC_ENDPOINT = getServerSolanaRpcUrl() || DEFAULT_PUBLIC_SOLANA_RPC;
const JITO_ENDPOINT = process.env.NEXT_PUBLIC_JITO_URL || 'https://ny.mainnet.block-engine.jito.wtf/api/v1/bundles';
const GAS_WALLET_ADDRESS = process.env.NEXT_PUBLIC_GAS_WALLET_PUBKEY;

export const config: MocatConfig = {
  cluster: CLUSTER,
  rpcEndpoint: RPC_ENDPOINT,
  jitoEndpoint: JITO_ENDPOINT,
  
  // Shield amount covers:
  // - Pump.fun creation fee: ~0.02 SOL
  // - Token mint rent: ~0.00204 SOL
  // - Metadata account rent: ~0.00561 SOL
  // - Privacy Cash deposit tx fee + rent buffer: ~0.005 SOL
  // - Privacy Cash withdraw tx fee: ~0.001 SOL
  // - Protocol fee: 1% of shield amount
  // - Buffer for safety: ~0.005 SOL
  // TOTAL: ~0.04 SOL minimum, recommend 0.06+ for safety
  defaultShieldAmount: 0.06, // SOL (recommended minimum with buffer)
  
  // Minimum required in deployer for Pump.fun creation
  // Pump.fun fee (~0.02) + rent (~0.008) + buffer
  minDeployerBalance: 0.03, // SOL
  
  // Privacy Cash transaction fee buffer
  // Complex ZK transactions cost more than regular transfers
  privacyCashTxFeeBuffer: 0.002, // SOL
  
  // Protocol fee in basis points (1% = 100 bps)
  protocolFeeBps: 100,
  
  gasWalletPublicKey: GAS_WALLET_ADDRESS,
};

// ============================================================================
// Constants
// ============================================================================

export const LAMPORTS_PER_SOL = 1_000_000_000;

// Minimum rent-exempt balance for accounts
export const RENT_EXEMPT_MINIMUM = 890880; // ~0.00089 SOL

// Transaction fee estimate
export const ESTIMATED_TX_FEE = 5000; // ~0.000005 SOL

// Jito tip account
export const JITO_TIP_ACCOUNT = new PublicKey('96gYZGLnJYVFmbjzopPSU6QiEV5fGqZNyN9nmNhvrZU4');

// Default Jito tip amount (10000 lamports = 0.00001 SOL)
export const DEFAULT_JITO_TIP = 10000;

// SOL mint address (native SOL)
export const SOL_MINT = 'So11111111111111111111111111111111111111112';

// USDC mint address (mainnet)
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculate protocol fee in lamports
 */
export function calculateProtocolFee(amountLamports: number): number {
  return Math.floor(amountLamports * config.protocolFeeBps / 10000);
}

/**
 * Calculate net amount after protocol fee
 */
export function calculateNetAmount(amountLamports: number): number {
  return amountLamports - calculateProtocolFee(amountLamports);
}

/**
 * Get gas wallet public key if configured
 */
export function getGasWalletPubkey(): PublicKey | null {
  if (!config.gasWalletPublicKey) return null;
  try {
    return new PublicKey(config.gasWalletPublicKey);
  } catch {
    return null;
  }
}

/**
 * Check if running in production (mainnet)
 */
export function isMainnet(): boolean {
  return config.cluster === 'mainnet-beta';
}

/**
 * Check if mock mode is enabled
 */
export function isMockMode(): boolean {
  // Default to mock mode unless explicitly set to 'privacycash' or 'live'
  const mode = process.env.NEXT_PUBLIC_PROOF_MODE;
  return mode !== 'privacycash' && mode !== 'live';
}

/**
 * Get RPC connection URL with any necessary auth
 */
export function getRpcUrl(): string {
  return config.rpcEndpoint;
}
