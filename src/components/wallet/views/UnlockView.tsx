"use client";

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Eye, EyeOff, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useWallet } from '@/src/lib/wallet/WalletContext';

interface Props {
  onSuccess: () => void;
}

export function UnlockView({ onSuccess }: Props) {
  const { unlockWallet, resetWallet, isLoading, error, clearError } = useWallet();
  
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [confirmReset, setConfirmReset] = useState('');

  const handleUnlock = async () => {
    if (!password) return;
    
    try {
      await unlockWallet(password);
      onSuccess();
    } catch {
      // Error handled by context
    }
  };

  const handleReset = () => {
    if (confirmReset === 'RESET') {
      resetWallet();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleUnlock();
    }
  };

  if (showReset) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="px-6 py-8 min-h-[400px] space-y-6"
      >
        <div className="text-center">
          <div className="w-16 h-16 mx-auto rounded-full border-2 border-red-500/50 flex items-center justify-center mb-4">
            <Trash2 className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="font-display text-xl font-medium">Reset Wallet</h2>
          <p className="text-sm text-muted mt-2">This will permanently delete your wallet from this device</p>
        </div>

        <div className="p-4 border border-red-500/30 rounded-xl bg-red-500/10">
          <p className="text-sm text-red-200/80">
            <strong className="text-red-200">Warning:</strong> You will lose access to all funds unless you have your recovery phrase backed up.
          </p>
        </div>

        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-2">
            Type RESET to confirm
          </label>
          <input
            type="text"
            value={confirmReset}
            onChange={(e) => setConfirmReset(e.target.value.toUpperCase())}
            placeholder="RESET"
            className="w-full px-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
            autoFocus
          />
        </div>

        <div className="space-y-3">
          <button
            onClick={handleReset}
            disabled={confirmReset !== 'RESET'}
            className="w-full py-3.5 bg-red-500 text-white rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50"
          >
            Delete Wallet
          </button>

          <button
            onClick={() => setShowReset(false)}
            className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
          >
            Cancel
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="px-6 py-8 min-h-[400px] space-y-6"
    >
      {/* Logo */}
      <div className="text-center">
        <div className="w-20 h-20 mx-auto rounded-full border-2 border-hairline flex items-center justify-center mb-4">
          <Image 
                  src="/specter-white.png" 
                  alt="Specter" 
                  width={48} 
                  height={48} 
                  className="object-contain opacity-80"
                />
        </div>
        <h1 className="font-display text-2xl font-medium">Welcome Back</h1>
        <p className="text-sm text-muted mt-2">Enter your password to unlock</p>
      </div>

      {/* Password Input */}
      <div>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => { setPassword(e.target.value); clearError(); }}
            onKeyDown={handleKeyDown}
            placeholder="Enter password"
            className="w-full px-4 py-3 pr-12 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Unlock Button */}
      <button
        onClick={handleUnlock}
        disabled={isLoading || !password}
        className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Unlocking...
          </>
        ) : (
          'Unlock'
        )}
      </button>

      {/* Forgot/Reset */}
      <div className="text-center">
        <button
          onClick={() => setShowReset(true)}
          className="text-xs text-muted hover:text-ink transition-colors"
        >
          Forgot password? Reset wallet
        </button>
      </div>
    </motion.div>
  );
}
