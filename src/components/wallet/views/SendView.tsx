"use client";

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, AlertCircle, Loader2, ExternalLink, CheckCircle } from 'lucide-react';
import { useWallet } from '@/src/lib/wallet/WalletContext';
import { isValidPublicKey } from '@/src/lib/wallet/solana';

interface Props {
  onBack: () => void;
}

type Step = 'form' | 'confirm' | 'sending' | 'success';

export function SendView({ onBack }: Props) {
  const { solBalance, sendSol, isLoading, error, clearError } = useWallet();
  
  const [step, setStep] = useState<Step>('form');
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [txSignature, setTxSignature] = useState<string | null>(null);

  const displayError = localError || error;
  const amountNum = parseFloat(amount) || 0;
  const fee = 0.000005; // Approximate transaction fee
  const total = amountNum + fee;

  const handleContinue = () => {
    setLocalError(null);
    clearError();
    
    if (!recipient.trim()) {
      setLocalError('Please enter a recipient address');
      return;
    }
    
    if (!isValidPublicKey(recipient.trim())) {
      setLocalError('Invalid Solana address');
      return;
    }
    
    if (!amount || amountNum <= 0) {
      setLocalError('Please enter an amount');
      return;
    }
    
    if (total > solBalance) {
      setLocalError('Insufficient balance');
      return;
    }
    
    setStep('confirm');
  };

  const handleSend = async () => {
    setStep('sending');
    
    try {
      const sig = await sendSol(recipient.trim(), amountNum);
      setTxSignature(sig);
      setStep('success');
    } catch {
      setStep('confirm');
    }
  };

  const handleSetMax = () => {
    const maxAmount = Math.max(0, solBalance - fee - 0.001); // Leave a little buffer
    setAmount(maxAmount.toFixed(6));
  };

  // Success View
  if (step === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="text-center">
          <div className="w-20 h-20 mx-auto rounded-full border-2 border-green-500 flex items-center justify-center mb-4">
            <CheckCircle className="w-10 h-10 text-green-400" />
          </div>
          <h2 className="font-display text-xl font-medium">Sent!</h2>
          <p className="text-sm text-muted mt-2">Your transaction has been submitted</p>
        </div>

        <div className="p-4 rounded-xl border border-hairline space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Amount</span>
            <span className="font-mono">{amountNum.toFixed(4)} SOL</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">To</span>
            <span className="font-mono text-xs">{recipient.slice(0, 8)}...{recipient.slice(-8)}</span>
          </div>
          {txSignature && (
            <div className="pt-2 border-t border-hairline">
              <a
                href={`https://explorer.solana.com/tx/${txSignature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 text-sm text-muted hover:text-ink transition-colors"
              >
                <span className="font-mono">{txSignature.slice(0, 8)}...{txSignature.slice(-8)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
        </div>

        <button
          onClick={onBack}
          className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider"
        >
          Done
        </button>
      </motion.div>
    );
  }

  // Sending View
  if (step === 'sending') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="px-6 py-8 min-h-[400px] flex items-center justify-center"
      >
        <div className="text-center">
          <Loader2 className="w-12 h-12 mx-auto animate-spin text-muted mb-4" />
          <h2 className="font-display text-xl font-medium">Sending...</h2>
          <p className="text-sm text-muted mt-2">Please wait while we process your transaction</p>
        </div>
      </motion.div>
    );
  }

  // Confirm View
  if (step === 'confirm') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        {/* Header */}
        <div className="flex items-center gap-3">
          <button onClick={() => setStep('form')} className="p-1 hover:bg-ink/5 rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="font-display text-xl font-medium">Confirm Send</h2>
        </div>

        {/* Amount */}
        <div className="text-center py-4">
          <p className="font-mono text-4xl font-medium">{amountNum.toFixed(4)}</p>
          <p className="text-muted mt-1">SOL</p>
        </div>

        {/* Details */}
        <div className="p-4 rounded-xl border border-hairline space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted">To</span>
            <span className="font-mono text-xs">{recipient.slice(0, 8)}...{recipient.slice(-8)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Network Fee</span>
            <span className="font-mono">~{fee.toFixed(6)} SOL</span>
          </div>
          <div className="flex justify-between text-sm border-t border-hairline pt-3">
            <span className="font-medium">Total</span>
            <span className="font-mono font-medium">{total.toFixed(6)} SOL</span>
          </div>
        </div>

        {displayError && (
          <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{displayError}</span>
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handleSend}
            disabled={isLoading}
            className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Send className="w-4 h-4" />
            Confirm & Send
          </button>

          <button
            onClick={() => setStep('form')}
            className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    );
  }

  // Form View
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
        <h2 className="font-display text-xl font-medium">Send SOL</h2>
      </div>

      {/* Form */}
      <div className="space-y-4">
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-2">Recipient Address</label>
          <input
            type="text"
            value={recipient}
            onChange={(e) => { setRecipient(e.target.value); setLocalError(null); clearError(); }}
            placeholder="Enter Solana address"
            className="w-full px-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
            autoFocus
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-muted uppercase tracking-wider">Amount</label>
            <button
              onClick={handleSetMax}
              className="text-xs text-muted hover:text-ink transition-colors"
            >
              Max: {solBalance.toFixed(4)} SOL
            </button>
          </div>
          <div className="relative">
            <input
              type="number"
              value={amount}
              onChange={(e) => { setAmount(e.target.value); setLocalError(null); clearError(); }}
              placeholder="0.00"
              step="0.0001"
              min="0"
              className="w-full px-4 py-3 pr-16 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted text-sm">SOL</span>
          </div>
        </div>
      </div>

      {displayError && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{displayError}</span>
        </div>
      )}

      <button
        onClick={handleContinue}
        disabled={!recipient || !amount}
        className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50"
      >
        Continue
      </button>
    </motion.div>
  );
}
