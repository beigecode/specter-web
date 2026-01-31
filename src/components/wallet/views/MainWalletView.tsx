"use client";

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Send, 
  QrCode, 
  CreditCard, 
  Clock, 
  RefreshCw, 
  Lock, 
  Copy, 
  Check,
  ChevronRight,
  Coins,
  LogOut,
  MoreVertical
} from 'lucide-react';
import { useWallet } from '@/src/lib/wallet/WalletContext';
import { shortenAddress } from '@/src/lib/wallet/solana';
import type { WalletView } from '../WalletDrawer';
import { useState } from 'react';

interface Props {
  onNavigate: (view: WalletView) => void;
}

export function MainWalletView({ onNavigate }: Props) {
  const { 
    account, 
    solBalance, 
    tokens,
    starpaySettings,
    refreshBalances, 
    lockWallet,
    resetWallet,
    isLoading 
  } = useWallet();
  
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  useEffect(() => {
    refreshBalances();
  }, []);

  const handleCopy = () => {
    if (account?.publicKey) {
      navigator.clipboard.writeText(account.publicKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshBalances();
    setIsRefreshing(false);
  };

  // Format balance with commas
  const formatBalance = (balance: number) => {
    if (balance < 0.0001) return '0.0000';
    return balance.toLocaleString('en-US', { 
      minimumFractionDigits: 4, 
      maximumFractionDigits: 4 
    });
  };

  // Estimate USD value (rough estimate)
  const estimatedUsd = solBalance * 180; // Approximate SOL price

  return (
    <div className="px-6 py-6 space-y-6">
      {/* Header with lock button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-ink/5 hover:bg-ink/10 transition-colors"
          >
            <span className="font-mono text-sm text-muted">
              {account ? shortenAddress(account.publicKey, 6) : '...'}
            </span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-green-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-muted" />
            )}
          </button>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-lg hover:bg-ink/5 transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 text-muted ${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={lockWallet}
            className="p-2 rounded-lg hover:bg-ink/5 transition-colors"
            title="Lock Wallet"
          >
            <Lock className="w-4 h-4 text-muted" />
          </button>
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="p-2 rounded-lg hover:bg-ink/5 transition-colors"
              title="More options"
            >
              <MoreVertical className="w-4 h-4 text-muted" />
            </button>
            
            {/* Dropdown Menu */}
            {showMenu && (
              <>
                <div 
                  className="fixed inset-0 z-40" 
                  onClick={() => {
                    setShowMenu(false);
                    setConfirmLogout(false);
                  }}
                />
                <div className="absolute right-0 top-full mt-2 w-48 bg-paper border border-hairline rounded-lg shadow-xl z-50 overflow-hidden">
                  <button
                    onClick={() => {
                      lockWallet();
                      setShowMenu(false);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 text-sm hover:bg-ink/5 transition-colors"
                  >
                    <Lock className="w-4 h-4 text-muted" />
                    <span>Lock Wallet</span>
                  </button>
                  
                  {!confirmLogout ? (
                    <button
                      onClick={() => setConfirmLogout(true)}
                      className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Logout & Delete</span>
                    </button>
                  ) : (
                    <div className="p-3 bg-red-500/10 border-t border-red-500/20">
                      <p className="text-xs text-red-300 mb-2">
                        This will delete your wallet. Make sure you have your recovery phrase!
                      </p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setConfirmLogout(false)}
                          className="flex-1 px-3 py-1.5 text-xs border border-hairline rounded hover:bg-ink/5 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => {
                            resetWallet();
                            setShowMenu(false);
                          }}
                          className="flex-1 px-3 py-1.5 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Balance Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="p-6 rounded-2xl border border-hairline bg-gradient-to-br from-ink/5 to-transparent"
      >
        <div className="text-center">
          <p className="text-sm text-muted uppercase tracking-wider mb-2">Total Balance</p>
          <h2 className="font-mono text-4xl font-medium tracking-tight">
            {isLoading ? (
              <span className="opacity-50">---</span>
            ) : (
              formatBalance(solBalance)
            )}
          </h2>
          <p className="text-sm text-muted mt-1">SOL</p>
          <p className="text-xs text-muted mt-2 font-mono">
            ≈ ${estimatedUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
      </motion.div>

      {/* Action Buttons */}
      <div className="grid grid-cols-4 gap-3">
        <button
          onClick={() => onNavigate('send')}
          className="flex flex-col items-center gap-2 p-3 rounded-xl border border-hairline hover:border-muted transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-ink/5 flex items-center justify-center">
            <Send className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">Send</span>
        </button>

        <button
          onClick={() => onNavigate('receive')}
          className="flex flex-col items-center gap-2 p-3 rounded-xl border border-hairline hover:border-muted transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-ink/5 flex items-center justify-center">
            <QrCode className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">Receive</span>
        </button>

        <button
          onClick={() => onNavigate('card')}
          className="flex flex-col items-center gap-2 p-3 rounded-xl border border-hairline hover:border-muted transition-colors relative"
        >
          <div className="w-10 h-10 rounded-full bg-ink/5 flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">Card</span>
          {!starpaySettings.apiKey && (
            <div className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-yellow-400" />
          )}
        </button>

        <button
          onClick={() => onNavigate('history')}
          className="flex flex-col items-center gap-2 p-3 rounded-xl border border-hairline hover:border-muted transition-colors"
        >
          <div className="w-10 h-10 rounded-full bg-ink/5 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
          <span className="text-xs font-medium">History</span>
        </button>
      </div>

      {/* Token List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium uppercase tracking-wider text-muted">Tokens</h3>
        </div>

        {/* SOL Entry */}
        <div className="flex items-center justify-between p-3 rounded-xl border border-hairline">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <span className="text-white font-bold text-xs">SOL</span>
            </div>
            <div>
              <p className="font-medium">Solana</p>
              <p className="text-xs text-muted">SOL</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-mono">{formatBalance(solBalance)}</p>
            <p className="text-xs text-muted font-mono">
              ${estimatedUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>

        {/* Other Tokens */}
        {tokens.length > 0 ? (
          tokens.map((token) => (
            <div 
              key={token.mint}
              className="flex items-center justify-between p-3 rounded-xl border border-hairline"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-ink/10 flex items-center justify-center">
                  <Coins className="w-4 h-4 text-muted" />
                </div>
                <div>
                  <p className="font-medium font-mono text-sm">
                    {token.symbol || shortenAddress(token.mint, 4)}
                  </p>
                  <p className="text-xs text-muted font-mono">{shortenAddress(token.mint, 4)}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono">{token.uiAmount.toLocaleString()}</p>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-6 text-sm text-muted">
            No other tokens found
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div className="space-y-2 pt-2">
        <button
          onClick={() => onNavigate('card')}
          className="w-full flex items-center justify-between p-4 rounded-xl border border-hairline hover:border-muted transition-colors group"
        >
          <div className="flex items-center gap-3">
            <CreditCard className="w-5 h-5 text-muted" />
            <div className="text-left">
              <p className="font-medium text-sm">Virtual Cards</p>
              <p className="text-xs text-muted">Issue Visa/Mastercard instantly</p>
              {/* Apple Pay & Google Pay badges */}
              <div className="flex items-center gap-2 mt-1.5">
                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-ink/10 rounded text-[10px]">
                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.0425 12.5713C17.0298 10.7989 17.8548 9.52511 19.5174 8.60636C18.5674 7.28136 17.1048 6.55011 15.1674 6.40011C13.3299 6.25636 11.3174 7.46261 10.5924 7.46261C9.82986 7.46261 8.06736 6.45011 6.65736 6.45011C3.74236 6.50011 0.642357 8.65636 0.642357 12.8189C0.642357 14.0626 0.867357 15.3501 1.31736 16.6814C1.91736 18.4439 4.01736 22.8939 6.21736 22.8189C7.52986 22.7876 8.45486 21.9064 10.1549 21.9064C11.8049 21.9064 12.6674 22.8189 14.1299 22.8189C16.3549 22.7876 18.2674 18.7501 18.8424 16.9814C15.6299 15.4689 17.0425 12.6651 17.0425 12.5713ZM14.0424 4.68761C15.4174 3.06886 15.2799 1.60011 15.2299 1.10011C14.0174 1.16886 12.6049 1.91886 11.8049 2.85636C10.9299 3.85636 10.4174 5.08136 10.5299 6.38136C11.8424 6.48136 13.0424 5.81886 14.0424 4.68761Z"/>
                  </svg>
                  <span>Pay</span>
                </div>
                <div className="flex items-center gap-1 px-1.5 py-0.5 bg-ink/10 rounded text-[10px]">
                  <svg className="w-3 h-3" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.345-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z"/>
                  </svg>
                  <span>Pay</span>
                </div>
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted group-hover:text-ink transition-colors" />
        </button>
      </div>
    </div>
  );
}
