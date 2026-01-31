"use client";

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Copy, Check, Share2 } from 'lucide-react';
import { useWallet } from '@/src/lib/wallet/WalletContext';

interface Props {
  onBack: () => void;
}

export function ReceiveView({ onBack }: Props) {
  const { account } = useWallet();
  const [copied, setCopied] = useState(false);

  const address = account?.publicKey || '';

  const handleCopy = () => {
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'My Solana Address',
          text: address,
        });
      } catch {
        // User cancelled
      }
    } else {
      handleCopy();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="px-6 py-8 min-h-[400px] space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-xl font-medium">Receive SOL</h2>
      </div>

      {/* QR Code Placeholder (simplified - just showing address) */}
      <div className="flex justify-center">
        <div className="w-48 h-48 rounded-2xl border-2 border-hairline bg-white flex items-center justify-center p-4">
          {/* Simple QR-like pattern using CSS grid */}
          <div className="w-full h-full bg-gradient-to-br from-ink/10 to-ink/5 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="grid grid-cols-5 gap-1 mb-2">
                {Array.from({ length: 25 }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-sm ${
                      Math.random() > 0.5 ? 'bg-ink' : 'bg-transparent'
                    }`}
                    style={{ backgroundColor: address ? (parseInt(address.charCodeAt(i % address.length).toString()) % 2 === 0 ? '#0a0a0a' : 'transparent') : 'transparent' }}
                  />
                ))}
              </div>
              <p className="text-[8px] text-ink/60">Scan to receive</p>
            </div>
          </div>
        </div>
      </div>

      {/* Address Display */}
      <div className="space-y-3">
        <label className="block text-xs text-muted uppercase tracking-wider text-center">
          Your Solana Address
        </label>
        <div 
          onClick={handleCopy}
          className="p-4 rounded-xl border border-hairline bg-ink/5 cursor-pointer hover:bg-ink/10 transition-colors"
        >
          <p className="font-mono text-sm text-center break-all leading-relaxed">
            {address}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={handleCopy}
          className="flex items-center justify-center gap-2 py-3 border border-hairline rounded-xl hover:border-muted transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-green-400" />
              <span className="text-sm font-medium">Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span className="text-sm font-medium">Copy</span>
            </>
          )}
        </button>

        <button
          onClick={handleShare}
          className="flex items-center justify-center gap-2 py-3 border border-hairline rounded-xl hover:border-muted transition-colors"
        >
          <Share2 className="w-4 h-4" />
          <span className="text-sm font-medium">Share</span>
        </button>
      </div>

      {/* Note */}
      <p className="text-xs text-muted text-center">
        Only send SOL and Solana tokens (SPL) to this address
      </p>
    </motion.div>
  );
}
