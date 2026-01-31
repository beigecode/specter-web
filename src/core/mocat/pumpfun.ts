/**
 * Pump.fun Integration
 * 
 * Provides functions for building Pump.fun token creation transactions.
 * Uses server-side API routes to avoid Node.js module issues in browser.
 */

'use client';

import { Connection, Keypair, PublicKey, Transaction } from '@solana/web3.js';
import type { CreateTokenParams, PumpfunReceipt, TokenMetadata } from './types';
import { config } from './config';

// ============================================================================
// Image Upload
// ============================================================================

/**
 * Upload image to IPFS via server-side API
 */
export async function uploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch('/api/upload-image', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || 'Failed to upload image');
  }

  const data = await response.json();
  return data.imageUrl;
}

// ============================================================================
// Metadata Upload
// ============================================================================

/**
 * Upload token metadata to IPFS
 */
export async function uploadMetadata(metadata: TokenMetadata, imageUrl: string): Promise<string> {
  const fullMetadata = {
    name: metadata.name,
    symbol: metadata.symbol,
    description: metadata.description || '',
    image: imageUrl,
    showName: true,
    createdOn: 'https://pump.fun',
    twitter: metadata.twitter || '',
    telegram: metadata.telegram || '',
    website: metadata.website || '',
  };

  const response = await fetch('/api/upload-metadata', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(fullMetadata),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || 'Failed to upload metadata');
  }

  const data = await response.json();
  return data.metadataUri;
}

// ============================================================================
// Transaction Building
// ============================================================================

/**
 * Build a Pump.fun create token transaction
 * Returns unsigned transaction (base64) for client signing
 */
export async function buildCreateTransaction(args: {
  deployerKeypair: Keypair;
  mintKeypair: Keypair;
  name: string;
  symbol: string;
  uri: string;
}): Promise<{ transaction: string; mint: string }> {
  const { deployerKeypair, mintKeypair, name, symbol, uri } = args;

  const response = await fetch('/api/pumpfun/build-create-tx', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      deployerSecretKey: Array.from(deployerKeypair.secretKey),
      mintSecretKey: Array.from(mintKeypair.secretKey),
      name,
      symbol,
      uri,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.message || errorData.error || 'Failed to build create transaction');
  }

  const data = await response.json();
  return {
    transaction: data.transaction,
    mint: data.mint,
  };
}

/**
 * Sign and send a Pump.fun create transaction
 */
export async function signAndSendCreateTransaction(args: {
  transactionBase64: string;
  deployerKeypair: Keypair;
  mintKeypair: Keypair;
  connection: Connection;
}): Promise<string> {
  const { transactionBase64, deployerKeypair, mintKeypair, connection } = args;

  // Deserialize transaction
  const txBuffer = Buffer.from(transactionBase64, 'base64');
  const transaction = Transaction.from(txBuffer);

  // Update blockhash (in case it changed)
  const { blockhash } = await connection.getLatestBlockhash('finalized');
  transaction.recentBlockhash = blockhash;
  transaction.feePayer = deployerKeypair.publicKey;

  // Sign with both deployer and mint keypairs
  transaction.sign(deployerKeypair, mintKeypair);

  // Send and confirm
  const signature = await connection.sendRawTransaction(transaction.serialize(), {
    skipPreflight: false,
    preflightCommitment: 'confirmed',
  });

  await connection.confirmTransaction(signature, 'confirmed');

  console.log(`[pumpfun] Transaction confirmed: ${signature}`);
  return signature;
}

// ============================================================================
// High-Level Create Flow
// ============================================================================

/**
 * Complete Pump.fun token creation flow
 * 1. Upload image (optional)
 * 2. Upload metadata
 * 3. Build transaction
 * 4. Return for signing/submission
 */
export async function prepareTokenCreation(args: {
  deployerKeypair: Keypair;
  metadata: TokenMetadata;
  imageFile?: File;
}): Promise<PumpfunReceipt> {
  const { deployerKeypair, metadata, imageFile } = args;

  console.log('[pumpfun] Preparing token creation...');
  console.log(`  Name: ${metadata.name}`);
  console.log(`  Symbol: ${metadata.symbol}`);

  // Step 1: Upload image if provided
  let imageUrl = metadata.imageUrl || '';
  if (imageFile) {
    console.log('[pumpfun] Uploading image...');
    imageUrl = await uploadImage(imageFile);
    console.log(`  Image URL: ${imageUrl}`);
  }

  // Step 2: Upload metadata
  console.log('[pumpfun] Uploading metadata...');
  const metadataUri = await uploadMetadata(metadata, imageUrl);
  console.log(`  Metadata URI: ${metadataUri}`);

  // Step 3: Generate mint keypair
  const mintKeypair = Keypair.generate();
  console.log(`  Mint: ${mintKeypair.publicKey.toBase58()}`);

  // Step 4: Build transaction
  console.log('[pumpfun] Building transaction...');
  const { transaction, mint } = await buildCreateTransaction({
    deployerKeypair,
    mintKeypair,
    name: metadata.name,
    symbol: metadata.symbol,
    uri: metadataUri,
  });

  console.log('[pumpfun] Token creation prepared');

  return {
    mintAddress: mint,
    mintSecretKey: Array.from(mintKeypair.secretKey),
    transactionBase64: transaction,
    createdAt: Date.now(),
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get Pump.fun token URL
 */
export function getPumpfunUrl(mintAddress: string): string {
  return `https://pump.fun/${mintAddress}`;
}

/**
 * Get Solscan URL for transaction
 */
export function getSolscanTxUrl(signature: string, cluster: string = 'mainnet'): string {
  const clusterParam = cluster === 'devnet' ? '?cluster=devnet' : '';
  return `https://solscan.io/tx/${signature}${clusterParam}`;
}

/**
 * Get Solscan URL for token
 */
export function getSolscanTokenUrl(mintAddress: string, cluster: string = 'mainnet'): string {
  const clusterParam = cluster === 'devnet' ? '?cluster=devnet' : '';
  return `https://solscan.io/token/${mintAddress}${clusterParam}`;
}
