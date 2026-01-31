'use client';

import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { Wallet, ExternalLink, LogOut, RefreshCw, Copy, Check } from 'lucide-react';
import { WizardMachine } from '@/src/core/mocat';
import { useState, useCallback } from 'react';
import Image from 'next/image';

interface StepConnectProps {
  machine: WizardMachine;
  onComplete: () => void;
}

export function StepConnect({ machine, onComplete }: StepConnectProps) {
  const { publicKey, connected, connecting, disconnect, wallet, wallets, select } = useWallet();
  const { setVisible } = useWalletModal();
  const [copied, setCopied] = useState(false);

  const handleConnect = () => {
    if (connected && publicKey) {
      onComplete();
    } else {
      setVisible(true);
    }
  };

  const handleDisconnect = useCallback(async () => {
    await disconnect();
  }, [disconnect]);

  const handleCopyAddress = useCallback(() => {
    if (publicKey) {
      navigator.clipboard.writeText(publicKey.toBase58());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [publicKey]);

  const handleSwitchWallet = () => {
    setVisible(true);
  };

  const shortenAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  return (
    <div className="space-y-6">
      {/* Connected State */}
      {connected && publicKey ? (
        <>
          {/* Wallet Card */}
          <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                {/* Wallet Icon */}
                <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center overflow-hidden">
                  {wallet?.adapter.icon ? (
                    <Image 
                      src={wallet.adapter.icon} 
                      alt={wallet.adapter.name}
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  ) : (
                    <Wallet className="w-6 h-6 text-ink" />
                  )}
                </div>
                <div>
                  <p className="text-sm text-muted">Connected with</p>
                  <p className="text-lg font-medium text-ink">{wallet?.adapter.name || 'Wallet'}</p>
                </div>
              </div>
              
              {/* Status Badge */}
              <div className="flex items-center gap-2 px-3 py-1 bg-ink/10 border border-ink/20 rounded-full">
                <span className="w-2 h-2 bg-ink rounded-full animate-pulse" />
                <span className="text-xs text-ink font-medium">Connected</span>
              </div>
            </div>

            {/* Address */}
            <div className="bg-paper/50 border border-hairline rounded-lg p-4 mb-4">
              <p className="text-xs text-muted mb-1">Wallet Address</p>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-sm text-ink break-all">
                  {publicKey.toBase58()}
                </p>
                <button
                  onClick={handleCopyAddress}
                  className="flex-shrink-0 p-2 hover:bg-hairline rounded transition-colors"
                  title="Copy address"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-ink" />
                  ) : (
                    <Copy className="w-4 h-4 text-muted" />
                  )}
                </button>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleSwitchWallet}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 border border-hairline rounded-lg hover:bg-hairline/50 transition-colors text-sm text-muted hover:text-ink"
              >
                <RefreshCw className="w-4 h-4" />
                Switch Wallet
              </button>
              <button
                onClick={handleDisconnect}
                className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-colors text-sm text-red-400"
              >
                <LogOut className="w-4 h-4" />
                Disconnect
              </button>
            </div>
          </div>

          {/* Continue Button */}
          <button
            onClick={handleConnect}
            className="w-full py-4 px-4 bg-ink text-paper font-medium rounded-lg hover:bg-ink/90 transition-colors text-lg glow"
          >
            Continue to Quote →
          </button>
        </>
      ) : (
        <>
          {/* Disconnected State */}
          <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center">
                <Wallet className="w-6 h-6 text-ink" />
              </div>
              <div>
                <h3 className="text-lg font-medium text-ink">Connect Wallet</h3>
                <p className="text-sm text-muted">Connect your Solana wallet to begin</p>
              </div>
            </div>

            <button
              onClick={handleConnect}
              disabled={connecting}
              className="w-full py-4 px-4 bg-ink text-paper font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-50 text-lg glow"
            >
              {connecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>

          {/* Available Wallets Preview */}
          <div className="bg-hairline/30 border border-hairline rounded-xl p-4">
            <p className="text-sm text-muted mb-3">Supported Wallets</p>
            <div className="flex flex-wrap gap-2">
              {wallets.slice(0, 5).map((w) => (
                <button
                  key={w.adapter.name}
                  onClick={() => {
                    select(w.adapter.name);
                    setTimeout(() => setVisible(true), 100);
                  }}
                  className="flex items-center gap-2 px-3 py-2 bg-paper/50 border border-hairline rounded-lg hover:border-muted transition-colors"
                >
                  {w.adapter.icon && (
                    <Image 
                      src={w.adapter.icon} 
                      alt={w.adapter.name}
                      width={20}
                      height={20}
                      className="rounded"
                    />
                  )}
                  <span className="text-sm text-ink">{w.adapter.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div className="text-center text-sm text-muted">
            <a 
              href="https://phantom.app" 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-ink hover:underline"
            >
              Don&apos;t have a wallet? Get Phantom <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </>
      )}
    </div>
  );
}
