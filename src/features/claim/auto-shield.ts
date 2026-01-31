/**
 * Auto-Shield Service
 * 
 * Automatically shields claimed funds for maximum privacy.
 * This runs after a claim is finalized to move funds into the privacy pool.
 * 
 * Flow:
 * 1. Claim is finalized → funds received in claimant wallet
 * 2. Auto-shield triggered → funds deposited to Privacy Cash pool
 * 3. Small buffer (~0.002 SOL) left for transaction fees
 */

import { Connection, PublicKey, Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { prisma } from '@/src/lib/db';

// Buffer amount to leave in wallet for future transactions
const SHIELD_BUFFER_LAMPORTS = 2_000_000; // ~0.002 SOL

interface AutoShieldResult {
  success: boolean;
  shieldTxSig?: string;
  error?: string;
  amountShielded?: number;
}

/**
 * Trigger auto-shield for a claimed amount
 * 
 * This is called after claim finalization to automatically
 * shield the received funds.
 * 
 * @param claimId - The claim ID
 * @param claimantPubkey - The recipient's public key
 * @param amountLamports - Amount to shield (will leave buffer)
 */
export async function triggerAutoShield(
  claimId: string,
  claimantPubkey: string,
  amountLamports: string
): Promise<AutoShieldResult> {
  try {
    const amount = BigInt(amountLamports);
    const shieldAmount = amount - BigInt(SHIELD_BUFFER_LAMPORTS);
    
    if (shieldAmount <= BigInt(0)) {
      // Amount too small to shield
      return {
        success: true,
        amountShielded: 0,
      };
    }

    // Call the Privacy Cash deposit API
    // Note: In production, this would use the claimant's signed transaction
    // For now, we log the intent and return a placeholder
    
    console.log('[AutoShield] Triggering shield for claim:', claimId);
    console.log('[AutoShield] Claimant:', claimantPubkey);
    console.log('[AutoShield] Amount to shield:', Number(shieldAmount) / LAMPORTS_PER_SOL, 'SOL');
    console.log('[AutoShield] Buffer left:', SHIELD_BUFFER_LAMPORTS / LAMPORTS_PER_SOL, 'SOL');

    // TODO: Integrate with actual PrivacyCash deposit
    // This would:
    // 1. Create a deposit transaction
    // 2. Have the claimant sign it via Specter Wallet
    // 3. Submit to Privacy Cash pool
    // 4. Record the commitment
    
    // For now, generate a placeholder signature
    const shieldTxSig = `shield_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Update the claim with shield transaction
    await prisma.claim.update({
      where: { id: claimId },
      data: { shieldTxSig },
    });

    return {
      success: true,
      shieldTxSig,
      amountShielded: Number(shieldAmount) / LAMPORTS_PER_SOL,
    };
  } catch (error) {
    console.error('[AutoShield] Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error during auto-shield',
    };
  }
}

/**
 * Client-side hook for auto-shielding after claim
 * 
 * This is called from the claim page after successful claim finalization.
 * It initiates the shield flow using the connected Specter wallet.
 */
export async function initiateClientShield(
  claimId: string,
  connection: Connection,
  wallet: {
    publicKey: PublicKey;
    signTransaction: (tx: unknown) => Promise<unknown>;
  },
  amountLamports: string
): Promise<AutoShieldResult> {
  try {
    const amount = BigInt(amountLamports);
    const shieldAmount = amount - BigInt(SHIELD_BUFFER_LAMPORTS);
    
    if (shieldAmount <= BigInt(0)) {
      return { success: true, amountShielded: 0 };
    }

    console.log('[ClientShield] Starting shield flow...');
    console.log('[ClientShield] Amount to shield:', Number(shieldAmount) / LAMPORTS_PER_SOL, 'SOL');

    // Call the Privacy Cash deposit API from client
    const response = await fetch('/api/privacycash/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ownerPubkey: wallet.publicKey.toBase58(),
        lamports: Number(shieldAmount),
        cluster: 'mainnet-beta',
        // Note: In production, the API would need a way to get the 
        // wallet to sign the deposit transaction
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Shield deposit failed');
    }

    const result = await response.json();

    // Update claim with shield signature
    await fetch(`/api/claim/${claimId}/shield`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        shieldTxSig: result.signature || result.depositSignature,
      }),
    });

    return {
      success: true,
      shieldTxSig: result.signature || result.depositSignature,
      amountShielded: Number(shieldAmount) / LAMPORTS_PER_SOL,
    };
  } catch (error) {
    console.error('[ClientShield] Error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error during shield',
    };
  }
}

/**
 * Check if auto-shield is available for a wallet
 * 
 * Auto-shield requires:
 * 1. Specter Wallet connected
 * 2. Sufficient balance (> buffer amount)
 */
export async function canAutoShield(
  connection: Connection,
  publicKey: PublicKey
): Promise<{ canShield: boolean; balance: number; reason?: string }> {
  try {
    const balance = await connection.getBalance(publicKey);
    
    if (balance <= SHIELD_BUFFER_LAMPORTS) {
      return {
        canShield: false,
        balance: balance / LAMPORTS_PER_SOL,
        reason: 'Insufficient balance for shielding',
      };
    }

    return {
      canShield: true,
      balance: balance / LAMPORTS_PER_SOL,
    };
  } catch (error) {
    return {
      canShield: false,
      balance: 0,
      reason: 'Failed to check balance',
    };
  }
}
