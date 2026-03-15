'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  if (!mounted) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 rounded-full border border-hairline bg-paper/70" />
          <p className="mt-4 text-sm text-muted">Loading wallet environment...</p>
        </div>
      </div>
    );
  }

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
