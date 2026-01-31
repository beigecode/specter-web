/**
 * Specter Wallet Adapter
 * 
 * A wallet adapter for the Specter browser extension wallet.
 * Prefers window.specter, falls back to window.solomon for legacy support.
 * 
 * IMPORTANT: Does NOT touch window.solana - Phantom and other wallets work normally.
 */

import {
  BaseMessageSignerWalletAdapter,
  WalletName,
  WalletReadyState,
  WalletNotReadyError,
  WalletNotConnectedError,
  WalletConnectionError,
  WalletSignTransactionError,
  WalletSignMessageError,
} from '@solana/wallet-adapter-base';
import { PublicKey, Transaction, VersionedTransaction } from '@solana/web3.js';

// Provider interface matching what inpage.ts exposes
interface SpecterProvider {
  isSpecter?: boolean;
  isSolomon?: boolean; // Legacy fallback
  name?: string;
  isConnected: boolean;
  publicKey: string | null;
  connect(): Promise<{ publicKey: string }>;
  disconnect(): Promise<void>;
  signTransaction(transaction: unknown): Promise<unknown>;
  signMessage(message: Uint8Array): Promise<{ signature: Uint8Array }>;
  request(args: { method: string; params?: unknown }): Promise<unknown>;
}

// Extend Window interface
declare global {
  interface Window {
    specter?: SpecterProvider;
    solomon?: SpecterProvider; // Legacy fallback
  }
}

export const SpecterWalletName = 'Specter' as WalletName<'Specter'>;

/**
 * Get the Specter provider from window
 * Prefers window.specter, falls back to window.solomon
 */
function getProvider(): SpecterProvider | null {
  if (typeof window === 'undefined') return null;
  
  // Prefer Specter
  if (window.specter?.isSpecter) {
    return window.specter;
  }
  
  // Fallback to Solomon (legacy)
  if (window.solomon?.isSolomon) {
    return window.solomon;
  }
  
  return null;
}

/**
 * Check if Specter wallet is installed
 */
export function isSpecterInstalled(): boolean {
  return getProvider() !== null;
}

/**
 * Specter Wallet Adapter
 * Implements the Solana wallet adapter interface for the Specter extension
 */
export class SpecterWalletAdapter extends BaseMessageSignerWalletAdapter {
  name = SpecterWalletName;
  url = 'https://bigspecter.vercel.app';
  icon = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0OCIgaGVpZ2h0PSI0OCIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9IiNhODU1ZjciIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48cGF0aCBkPSJNOSAxMGg2Ii8+PHBhdGggZD0iTTEyIDEydi00Ii8+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cGF0aCBkPSJNOCAxNGMxLjMzIDEuMzMgMi42NyAyIDQgMnMyLjY3LS42NyA0LTIiLz48L3N2Zz4=';
  
  // Support legacy and versioned transactions
  readonly supportedTransactionVersions = new Set(['legacy', 0] as const);
  
  private _connecting = false;
  private _publicKey: PublicKey | null = null;
  private _readyState: WalletReadyState = WalletReadyState.NotDetected;

  constructor() {
    super();
    
    // Check ready state on construction
    if (typeof window !== 'undefined') {
      this._checkReadyState();
      
      // Re-check when page loads (provider may inject after adapter init)
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => this._checkReadyState());
      }
      
      // Also listen for custom event from extension
      window.addEventListener('specter#initialized', () => this._checkReadyState());
    }
  }

  private _checkReadyState(): void {
    const provider = getProvider();
    if (provider) {
      this._readyState = WalletReadyState.Installed;
    } else {
      this._readyState = WalletReadyState.NotDetected;
    }
    this.emit('readyStateChange', this._readyState);
  }

  get publicKey(): PublicKey | null {
    return this._publicKey;
  }

  get connecting(): boolean {
    return this._connecting;
  }

  get connected(): boolean {
    return !!this._publicKey;
  }

  get readyState(): WalletReadyState {
    return this._readyState;
  }

  async connect(): Promise<void> {
    try {
      if (this.connected || this._connecting) return;
      
      this._connecting = true;

      const provider = getProvider();
      if (!provider) {
        throw new WalletNotReadyError();
      }

      const { publicKey } = await provider.connect();
      
      if (!publicKey) {
        throw new WalletNotConnectedError();
      }

      this._publicKey = new PublicKey(publicKey);
      this.emit('connect', this._publicKey);
    } catch (error) {
      const walletError = new WalletConnectionError((error as Error)?.message, error);
      this.emit('error', walletError);
      throw walletError;
    } finally {
      this._connecting = false;
    }
  }

  async disconnect(): Promise<void> {
    const provider = getProvider();
    
    if (provider) {
      try {
        await provider.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }

    this._publicKey = null;
    this.emit('disconnect');
  }

  async signTransaction<T extends Transaction | VersionedTransaction>(transaction: T): Promise<T> {
    try {
      const provider = getProvider();
      
      if (!provider) {
        throw new WalletNotReadyError();
      }
      
      if (!this._publicKey) {
        throw new WalletNotConnectedError();
      }

      // Serialize transaction for sending to extension
      const serialized = transaction.serialize({ 
        requireAllSignatures: false,
        verifySignatures: false,
      });

      const response = await provider.signTransaction({
        transaction: Array.from(serialized),
      });

      // TODO: Deserialize signed transaction from response
      // For now, return the original (extension needs to implement full signing)
      return transaction;
    } catch (error) {
      throw new WalletSignTransactionError((error as Error).message);
    }
  }

  async signAllTransactions<T extends Transaction | VersionedTransaction>(transactions: T[]): Promise<T[]> {
    // Sign transactions one by one
    return Promise.all(transactions.map(tx => this.signTransaction(tx)));
  }

  async signMessage(message: Uint8Array): Promise<Uint8Array> {
    try {
      const provider = getProvider();
      
      if (!provider) {
        throw new WalletNotReadyError();
      }
      
      if (!this._publicKey) {
        throw new WalletNotConnectedError();
      }

      const { signature } = await provider.signMessage(message);
      return signature;
    } catch (error) {
      throw new WalletSignMessageError((error as Error).message);
    }
  }
}
