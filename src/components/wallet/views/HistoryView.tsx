"use client";

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, ArrowDownLeft, RefreshCw, ExternalLink, Clock } from 'lucide-react';
import { useWallet } from '@/src/lib/wallet/WalletContext';
import { shortenAddress } from '@/src/lib/wallet/solana';

interface Props {
  onBack: () => void;
}

export function HistoryView({ onBack }: Props) {
  const { transactions, refreshHistory } = useWallet();
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    refreshHistory();
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshHistory();
    setIsRefreshing(false);
  };

  const formatDate = (timestamp: number | null) => {
    if (!timestamp) return 'Unknown';
    const date = new Date(timestamp * 1000);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="px-6 py-8 min-h-[400px] space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-medium">History</h2>
        </div>
        <button
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="p-2 rounded-lg hover:bg-ink/5 transition-colors"
        >
          <RefreshCw className={`w-4 h-4 text-muted ${isRefreshing ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Transaction List */}
      <div className="space-y-2">
        {transactions.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="w-12 h-12 mx-auto text-muted/40 mb-4" />
            <p className="text-muted">No transactions yet</p>
            <p className="text-xs text-muted/60 mt-1">Your transaction history will appear here</p>
          </div>
        ) : (
          transactions.map((tx, index) => (
            <motion.a
              key={tx.signature}
              href={`https://explorer.solana.com/tx/${tx.signature}`}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="flex items-center justify-between p-4 rounded-xl border border-hairline hover:border-muted transition-colors group"
            >
              <div className="flex items-center gap-3">
                {/* Icon */}
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  tx.type === 'send' 
                    ? 'bg-red-500/10' 
                    : tx.type === 'receive' 
                    ? 'bg-green-500/10' 
                    : 'bg-ink/5'
                }`}>
                  {tx.type === 'send' ? (
                    <ArrowUpRight className="w-4 h-4 text-red-400" />
                  ) : tx.type === 'receive' ? (
                    <ArrowDownLeft className="w-4 h-4 text-green-400" />
                  ) : (
                    <Clock className="w-4 h-4 text-muted" />
                  )}
                </div>

                {/* Details */}
                <div>
                  <p className="font-medium text-sm capitalize">
                    {tx.type === 'send' ? 'Sent' : tx.type === 'receive' ? 'Received' : 'Transaction'}
                  </p>
                  <p className="text-xs text-muted">
                    {tx.otherParty 
                      ? `${tx.type === 'send' ? 'To' : 'From'} ${shortenAddress(tx.otherParty, 4)}`
                      : formatDate(tx.blockTime)
                    }
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Amount */}
                {tx.amount !== undefined && (
                  <div className="text-right">
                    <p className={`font-mono text-sm ${
                      tx.type === 'send' ? 'text-red-400' : tx.type === 'receive' ? 'text-green-400' : ''
                    }`}>
                      {tx.type === 'send' ? '-' : tx.type === 'receive' ? '+' : ''}
                      {tx.amount.toFixed(4)} SOL
                    </p>
                    {tx.status === 'failed' && (
                      <span className="text-xs text-red-400">Failed</span>
                    )}
                  </div>
                )}
                
                <ExternalLink className="w-3.5 h-3.5 text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </motion.a>
          ))
        )}
      </div>
    </motion.div>
  );
}
