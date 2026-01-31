/**
 * Ephemeral Deployer Wallet
 * 
 * Generates and manages ephemeral deployer wallets for Pump.fun token creation.
 * Wallet is created in-browser and can be exported for later use.
 */

'use client';

import { Keypair } from '@solana/web3.js';
import bs58 from 'bs58';
import type { DeployerWalletExport, DeployerReceipt } from './types';

// Module-level keypair storage
let ephemeralKeypair: Keypair | null = null;

// ============================================================================
// Keypair Management
// ============================================================================

/**
 * Get the current ephemeral wallet
 */
export function getEphemeralWallet(): Keypair | null {
  return ephemeralKeypair;
}

/**
 * Set the ephemeral wallet
 */
export function setEphemeralWallet(kp: Keypair | null): void {
  ephemeralKeypair = kp;
}

/**
 * Create a new ephemeral deployer wallet
 */
export function createEphemeralWallet(): Keypair {
  const kp = Keypair.generate();
  setEphemeralWallet(kp);
  console.log(`[ephemeral] Created deployer wallet: ${kp.publicKey.toBase58()}`);
  return kp;
}

/**
 * Clear the ephemeral wallet from memory
 */
export function clearEphemeralWallet(): void {
  ephemeralKeypair = null;
  console.log('[ephemeral] Cleared deployer wallet');
}

// ============================================================================
// Export Functions
// ============================================================================

/**
 * Export private key in base58 format (for wallet import)
 */
export function exportPrivateKeyBase58(keypair: Keypair | null): string | null {
  if (!keypair) return null;
  return bs58.encode(keypair.secretKey);
}

/**
 * Export private key as JSON array (for programmatic use)
 */
export function exportPrivateKeyJSON(keypair: Keypair | null): string | null {
  if (!keypair) return null;
  return JSON.stringify(Array.from(keypair.secretKey));
}

/**
 * Export complete wallet credentials
 */
export function exportWallet(keypair: Keypair | null): DeployerWalletExport | null {
  if (!keypair) return null;
  
  const privateKeyBase58 = exportPrivateKeyBase58(keypair);
  const privateKeyJSON = exportPrivateKeyJSON(keypair);
  
  if (!privateKeyBase58 || !privateKeyJSON) return null;
  
  return {
    publicKey: keypair.publicKey.toBase58(),
    privateKeyBase58,
    privateKeyJSON,
    instructions: `To import this wallet into Phantom or Solflare:

1. Open your wallet extension (Phantom/Solflare)
2. Go to Settings → Add/Import Wallet
3. Select "Import Private Key" or "Import Secret Key"
4. Paste the Private Key (Base58) below
5. Name it "Deployer Wallet" or similar

You can now use this wallet to:
- Claim Pump.fun Creator Rewards
- Log into pump.fun directly
- Deploy tokens manually if needed

⚠️ WARNING: Keep this private key secure! 
Anyone with access can control this wallet.`,
    createdAt: Date.now(),
  };
}

/**
 * Get deployer receipt (for wizard state)
 */
export function getDeployerReceipt(keypair: Keypair | null): DeployerReceipt | null {
  if (!keypair) return null;
  
  return {
    publicKey: keypair.publicKey.toBase58(),
    createdAt: Date.now(),
  };
}

// ============================================================================
// Import Functions
// ============================================================================

/**
 * Import a wallet from base58 private key
 */
export function importFromBase58(privateKeyBase58: string): Keypair {
  const secretKey = bs58.decode(privateKeyBase58);
  const kp = Keypair.fromSecretKey(secretKey);
  setEphemeralWallet(kp);
  console.log(`[ephemeral] Imported deployer wallet: ${kp.publicKey.toBase58()}`);
  return kp;
}

/**
 * Import a wallet from JSON array
 */
export function importFromJSON(privateKeyJSON: string): Keypair {
  const secretKeyArray = JSON.parse(privateKeyJSON);
  const secretKey = Uint8Array.from(secretKeyArray);
  const kp = Keypair.fromSecretKey(secretKey);
  setEphemeralWallet(kp);
  console.log(`[ephemeral] Imported deployer wallet: ${kp.publicKey.toBase58()}`);
  return kp;
}

// ============================================================================
// Certificate Generation
// ============================================================================

/**
 * Generate a deployer certificate for download
 */
export function generateCertificate(keypair: Keypair | null): string | null {
  const exportData = exportWallet(keypair);
  if (!exportData) return null;
  
  const certificate = {
    type: 'mocat-deployer-certificate',
    version: 1,
    exportedAt: new Date().toISOString(),
    wallet: {
      publicKey: exportData.publicKey,
      privateKeyBase58: exportData.privateKeyBase58,
      privateKeyJSON: exportData.privateKeyJSON,
    },
    instructions: exportData.instructions,
    warning: 'KEEP THIS FILE SECURE. Anyone with access can control this wallet.',
  };
  
  return JSON.stringify(certificate, null, 2);
}

/**
 * Trigger download of the deployer certificate
 */
export function downloadCertificate(keypair: Keypair | null): void {
  const cert = generateCertificate(keypair);
  if (!cert) {
    console.error('[ephemeral] No keypair to export');
    return;
  }
  
  const blob = new Blob([cert], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `deployer-${keypair!.publicKey.toBase58().slice(0, 8)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  console.log('[ephemeral] Certificate downloaded');
}

// ============================================================================
// React Hook (optional utility)
// ============================================================================

import { useState, useCallback, useEffect } from 'react';

export function useEphemeralWallet() {
  const [keypair, setKeypair] = useState<Keypair | null>(ephemeralKeypair);

  useEffect(() => {
    // Sync with module-level state
    const interval = setInterval(() => {
      if (ephemeralKeypair !== keypair) {
        setKeypair(ephemeralKeypair);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [keypair]);

  const create = useCallback(() => {
    const kp = createEphemeralWallet();
    setKeypair(kp);
    return kp;
  }, []);

  const clear = useCallback(() => {
    clearEphemeralWallet();
    setKeypair(null);
  }, []);

  const exportWalletData = useCallback((): DeployerWalletExport | null => {
    return exportWallet(keypair);
  }, [keypair]);

  const download = useCallback(() => {
    downloadCertificate(keypair);
  }, [keypair]);

  return {
    keypair,
    publicKey: keypair?.publicKey.toBase58() || null,
    create,
    clear,
    exportWallet: exportWalletData,
    downloadCertificate: download,
    receipt: keypair ? getDeployerReceipt(keypair) : null,
  };
}
