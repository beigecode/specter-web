/**
 * Jito Integration
 * 
 * Provides functions for submitting transactions via Jito bundles.
 * Uses server-side API routes for bundle submission.
 */

'use client';

import { Transaction } from '@solana/web3.js';
import type { JitoBundleResult, SubmitReceipt } from './types';
import { DEFAULT_JITO_TIP } from './config';
import { getClientSolanaRpcUrl, getClientSolanaWsUrl } from '@/src/lib/solana-rpc';

// ============================================================================
// Bundle Submission
// ============================================================================

/**
 * Submit transactions as a Jito bundle
 */
export async function submitJitoBundle(args: {
  transactions: Transaction[];
  tipAmount?: number;
}): Promise<JitoBundleResult> {
  const { transactions, tipAmount = DEFAULT_JITO_TIP } = args;

  // Serialize transactions to base64
  const serializedTxs = transactions.map(tx => {
    const serialized = tx.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });
    return Buffer.from(serialized).toString('base64');
  });

  const response = await fetch('/api/jito/submit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      transactions: serializedTxs,
      tipAmount,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || `Jito bundle submission failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Submit a single transaction via Jito
 */
export async function submitViaJito(args: {
  transaction: Transaction;
  tipAmount?: number;
}): Promise<SubmitReceipt> {
  const { transaction, tipAmount } = args;

  console.log('[jito] Submitting transaction via Jito bundle...');

  const result = await submitJitoBundle({
    transactions: [transaction],
    tipAmount,
  });

  console.log(`[jito] Bundle submitted: ${result.bundleId}`);

  return {
    signature: result.bundleId, // Jito returns bundle ID, not individual tx sigs
    method: 'jito',
    bundleId: result.bundleId,
    mintAddress: '', // Caller should fill this in
    status: 'pending',
    createdAt: Date.now(),
  };
}

// ============================================================================
// Direct RPC Submission (fallback)
// ============================================================================

import { Connection, Keypair } from '@solana/web3.js';

/**
 * Submit transaction directly via RPC (fallback if Jito fails)
 */
export async function submitDirect(args: {
  transaction: Transaction;
  signers: Keypair[];
  connection?: Connection;
}): Promise<SubmitReceipt> {
  const { transaction, signers, connection: providedConnection } = args;

  const connection = providedConnection || new Connection(getClientSolanaRpcUrl(), {
    commitment: 'confirmed',
    wsEndpoint: getClientSolanaWsUrl(),
  });

  console.log('[jito] Submitting transaction directly via RPC...');

  // Update blockhash
  const { blockhash } = await connection.getLatestBlockhash('finalized');
  transaction.recentBlockhash = blockhash;

  // Sign with all signers
  if (signers.length > 0) {
    transaction.sign(...signers);
  }

  // Send and confirm
  const signature = await connection.sendRawTransaction(transaction.serialize(), {
    skipPreflight: false,
    preflightCommitment: 'confirmed',
  });

  await connection.confirmTransaction(signature, 'confirmed');

  console.log(`[jito] Transaction confirmed: ${signature}`);

  return {
    signature,
    method: 'direct',
    mintAddress: '', // Caller should fill this in
    status: 'confirmed',
    createdAt: Date.now(),
  };
}

// ============================================================================
// Smart Submission (tries Jito, falls back to direct)
// ============================================================================

/**
 * Submit transaction via best available method
 * Tries Jito first, falls back to direct RPC
 */
export async function submitTransaction(args: {
  transaction: Transaction;
  signers: Keypair[];
  connection?: Connection;
  preferJito?: boolean;
  tipAmount?: number;
}): Promise<SubmitReceipt> {
  const { transaction, signers, connection, preferJito = true, tipAmount } = args;

  if (preferJito) {
    try {
      // Sign first for Jito
      if (signers.length > 0) {
        transaction.sign(...signers);
      }

      return await submitViaJito({
        transaction,
        tipAmount,
      });
    } catch (error) {
      console.warn('[jito] Jito submission failed, falling back to direct RPC:', error);
    }
  }

  // Fallback to direct RPC
  return submitDirect({
    transaction,
    signers,
    connection,
  });
}
