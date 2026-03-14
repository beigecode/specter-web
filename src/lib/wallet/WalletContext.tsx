"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from 'react';
import { Keypair } from '@solana/web3.js';
import {
  hasVault,
  getStoredVault,
  createVault,
  importVault,
  unlockVault,
  clearVault,
  getKeypairFromVault,
  getStarpaySettings,
  saveStarpayApiKey,
  SERVER_MANAGED_STARPAY_KEY,
  type VaultAccount,
  type EncryptedVault,
  type StarpaySettings,
} from './vault';
import {
  getSolBalance,
  getTokenBalances,
  getTransactionHistory,
  transferSol,
  type TokenBalance,
  type TransactionHistoryItem,
} from './solana';

// ============================================================================
// Types
// ============================================================================

export type WalletStatus = 'loading' | 'no-wallet' | 'locked' | 'unlocked';

export interface WalletState {
  status: WalletStatus;
  account: VaultAccount | null;
  keypair: Keypair | null;
  mnemonic: string | null; // Only available during creation
  solBalance: number;
  tokens: TokenBalance[];
  transactions: TransactionHistoryItem[];
  starpaySettings: StarpaySettings;
  isLoading: boolean;
  error: string | null;
}

export interface WalletActions {
  // Wallet lifecycle
  createWallet: (password: string) => Promise<string>; // Returns mnemonic
  importWallet: (mnemonic: string, password: string) => Promise<void>;
  unlockWallet: (password: string) => Promise<void>;
  lockWallet: () => void;
  resetWallet: () => void;
  clearMnemonic: () => void;
  
  // Balance & history
  refreshBalances: () => Promise<void>;
  refreshHistory: () => Promise<void>;
  
  // Transactions
  sendSol: (to: string, amount: number) => Promise<string>;
  
  // Starpay
  setStarpayApiKey: (apiKey: string) => void;
  refreshStarpaySettings: () => void;
  
  // UI
  clearError: () => void;
}

interface WalletContextValue extends WalletState, WalletActions {}

// ============================================================================
// Context
// ============================================================================

const WalletContext = createContext<WalletContextValue | null>(null);

export function useWallet(): WalletContextValue {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
}

// ============================================================================
// Provider
// ============================================================================

interface WalletProviderProps {
  children: ReactNode;
}

export function WalletProvider({ children }: WalletProviderProps) {
  const [status, setStatus] = useState<WalletStatus>('loading');
  const [account, setAccount] = useState<VaultAccount | null>(null);
  const [keypair, setKeypair] = useState<Keypair | null>(null);
  const [mnemonic, setMnemonic] = useState<string | null>(null);
  const [vault, setVault] = useState<EncryptedVault | null>(null);
  
  const [solBalance, setSolBalance] = useState(0);
  const [tokens, setTokens] = useState<TokenBalance[]>([]);
  const [transactions, setTransactions] = useState<TransactionHistoryItem[]>([]);
  const [starpaySettings, setStarpaySettings] = useState<StarpaySettings>({
    apiKey: SERVER_MANAGED_STARPAY_KEY,
    savedOrders: [],
  });
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize on mount
  useEffect(() => {
    const stored = getStoredVault();
    if (stored) {
      setVault(stored);
      setStatus('locked');
    } else {
      setStatus('no-wallet');
    }
    
    // Load starpay settings
    setStarpaySettings(getStarpaySettings());
  }, []);

  // Auto-refresh balances when unlocked
  useEffect(() => {
    if (status === 'unlocked' && account) {
      refreshBalances();
      refreshHistory();
      
      // Refresh every 30 seconds
      const interval = setInterval(() => {
        refreshBalances();
      }, 30000);
      
      return () => clearInterval(interval);
    }
  }, [status, account?.publicKey]);

  // ============================================================================
  // Actions
  // ============================================================================

  const createWallet = useCallback(async (password: string): Promise<string> => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await createVault(password);
      setVault(result.vault);
      setAccount(result.firstAccount);
      setMnemonic(result.mnemonic);
      
      // Derive keypair
      const kp = getKeypairFromVault({ mnemonic: result.mnemonic, accounts: [result.firstAccount] }, 0);
      setKeypair(kp);
      
      setStatus('unlocked');
      return result.mnemonic;
    } catch (err) {
      setError((err as Error).message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const importWalletAction = useCallback(async (mnemonicInput: string, password: string) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await importVault(mnemonicInput, password);
      setVault(result.vault);
      setAccount(result.firstAccount);
      
      // Derive keypair
      const normalized = mnemonicInput.trim().toLowerCase().replace(/\s+/g, ' ');
      const kp = getKeypairFromVault({ mnemonic: normalized, accounts: [result.firstAccount] }, 0);
      setKeypair(kp);
      
      setStatus('unlocked');
    } catch (err) {
      setError((err as Error).message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const unlockWalletAction = useCallback(async (password: string) => {
    if (!vault) {
      throw new Error('No wallet found');
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const decrypted = await unlockVault(vault, password);
      setAccount(decrypted.accounts[0] || null);
      
      // Derive keypair
      const kp = getKeypairFromVault(decrypted, 0);
      setKeypair(kp);
      
      setStatus('unlocked');
    } catch (err) {
      setError((err as Error).message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [vault]);

  const lockWallet = useCallback(() => {
    setKeypair(null);
    setMnemonic(null);
    setSolBalance(0);
    setTokens([]);
    setTransactions([]);
    setStatus('locked');
    setError(null);
  }, []);

  const resetWallet = useCallback(() => {
    clearVault();
    setVault(null);
    setAccount(null);
    setKeypair(null);
    setMnemonic(null);
    setSolBalance(0);
    setTokens([]);
    setTransactions([]);
    setStarpaySettings({ apiKey: '', savedOrders: [] });
    setStatus('no-wallet');
    setError(null);
  }, []);

  const clearMnemonicAction = useCallback(() => {
    setMnemonic(null);
  }, []);

  const refreshBalances = useCallback(async () => {
    if (!account) return;
    
    try {
      const [sol, tokenList] = await Promise.all([
        getSolBalance(account.publicKey),
        getTokenBalances(account.publicKey),
      ]);
      setSolBalance(sol);
      setTokens(tokenList);
    } catch (err) {
      console.error('Failed to refresh balances:', err);
    }
  }, [account]);

  const refreshHistory = useCallback(async () => {
    if (!account) return;
    
    try {
      const history = await getTransactionHistory(account.publicKey, 20);
      setTransactions(history);
    } catch (err) {
      console.error('Failed to refresh history:', err);
    }
  }, [account]);

  const sendSol = useCallback(async (to: string, amount: number): Promise<string> => {
    if (!keypair) {
      throw new Error('Wallet is locked');
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const signature = await transferSol(keypair, to, amount, 'high');
      // Refresh balances after send
      setTimeout(refreshBalances, 2000);
      return signature;
    } catch (err) {
      setError((err as Error).message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [keypair, refreshBalances]);

  const setStarpayApiKeyAction = useCallback((apiKey: string) => {
    saveStarpayApiKey(apiKey);
    setStarpaySettings(prev => ({ ...prev, apiKey }));
  }, []);

  const refreshStarpaySettings = useCallback(() => {
    setStarpaySettings(getStarpaySettings());
  }, []);

  const clearErrorAction = useCallback(() => {
    setError(null);
  }, []);

  // ============================================================================
  // Context Value
  // ============================================================================

  const value: WalletContextValue = {
    status,
    account,
    keypair,
    mnemonic,
    solBalance,
    tokens,
    transactions,
    starpaySettings,
    isLoading,
    error,
    
    createWallet,
    importWallet: importWalletAction,
    unlockWallet: unlockWalletAction,
    lockWallet,
    resetWallet,
    clearMnemonic: clearMnemonicAction,
    refreshBalances,
    refreshHistory,
    sendSol,
    setStarpayApiKey: setStarpayApiKeyAction,
    refreshStarpaySettings,
    clearError: clearErrorAction,
  };

  return (
    <WalletContext.Provider value={value}>
      {children}
    </WalletContext.Provider>
  );
}
