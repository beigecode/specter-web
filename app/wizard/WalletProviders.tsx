'use client';

import { useMemo, type ReactNode } from 'react';
import { 
  ConnectionProvider, 
  WalletProvider 
} from '@solana/wallet-adapter-react';
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui';
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
  TorusWalletAdapter,
  LedgerWalletAdapter,
  CoinbaseWalletAdapter,
} from '@solana/wallet-adapter-wallets';
import { getClientSolanaRpcUrl, getClientSolanaWsUrl } from '@/src/lib/solana-rpc';

// Specter Wallet Adapter
import { SpecterWalletAdapter } from '@/src/lib/wallet-adapters';

// Import wallet adapter CSS
import '@solana/wallet-adapter-react-ui/styles.css';

interface WalletProvidersProps {
  children: ReactNode;
}

export function WalletProviders({ children }: WalletProvidersProps) {
  const endpoint = useMemo(() => {
    return getClientSolanaRpcUrl();
  }, []);
  const config = useMemo(() => {
    return {
      commitment: 'confirmed' as const,
      wsEndpoint: getClientSolanaWsUrl(),
    };
  }, []);

  // Configure wallets - Specter first for priority, then other wallets
  const wallets = useMemo(() => [
    new SpecterWalletAdapter(), // Specter Wallet (privacy-first)
    new PhantomWalletAdapter(),
    new SolflareWalletAdapter(),
    new TorusWalletAdapter(),
    new LedgerWalletAdapter(),
    new CoinbaseWalletAdapter(),
  ], []);

  return (
    <ConnectionProvider endpoint={endpoint} config={config}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          {children}
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
