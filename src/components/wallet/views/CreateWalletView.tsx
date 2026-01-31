"use client";

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Copy, Check, AlertCircle, Loader2, ArrowRight, Import } from 'lucide-react';
import Image from 'next/image';
import { useWallet } from '@/src/lib/wallet/WalletContext';
import { validateMnemonic } from '@/src/lib/wallet/vault';

interface Props {
  onSuccess: () => void;
}

type Step = 'choice' | 'create-password' | 'show-phrase' | 'import-phrase' | 'import-password';

export function CreateWalletView({ onSuccess }: Props) {
  const { createWallet, importWallet, isLoading, error, clearError } = useWallet();
  
  const [step, setStep] = useState<Step>('choice');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mnemonic, setMnemonic] = useState('');
  const [importPhrase, setImportPhrase] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleCreateNew = () => {
    setStep('create-password');
  };

  const handleImport = () => {
    setStep('import-phrase');
  };

  const handleCreatePassword = async () => {
    setLocalError(null);
    
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters');
      return;
    }
    
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }
    
    try {
      const phrase = await createWallet(password);
      setMnemonic(phrase);
      setStep('show-phrase');
    } catch {
      // Error is handled by context
    }
  };

  const handleImportPhrase = () => {
    setLocalError(null);
    
    const normalized = importPhrase.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!validateMnemonic(normalized)) {
      setLocalError('Invalid recovery phrase. Please check and try again.');
      return;
    }
    
    setStep('import-password');
  };

  const handleImportPassword = async () => {
    setLocalError(null);
    
    if (password.length < 8) {
      setLocalError('Password must be at least 8 characters');
      return;
    }
    
    if (password !== confirmPassword) {
      setLocalError('Passwords do not match');
      return;
    }
    
    try {
      await importWallet(importPhrase, password);
      onSuccess();
    } catch {
      // Error is handled by context
    }
  };

  const handleCopyPhrase = () => {
    navigator.clipboard.writeText(mnemonic);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmBackup = () => {
    if (confirmed) {
      onSuccess();
    }
  };

  const displayError = localError || error;

  return (
    <div className="px-6 py-8 min-h-[500px]">
      <AnimatePresence mode="wait">
        {/* Step: Choice */}
        {step === 'choice' && (
          <motion.div
            key="choice"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            {/* Logo */}
            <div className="text-center">
              <div className="w-20 h-20 mx-auto rounded-full border-2 border-hairline flex items-center justify-center mb-4 overflow-hidden">
                <Image 
                  src="/specter-white.png" 
                  alt="Specter" 
                  width={48} 
                  height={48} 
                  className="object-contain opacity-80"
                />
              </div>
              <h1 className="font-display text-2xl font-medium">Specter Wallet</h1>
              <p className="text-sm text-muted mt-2">Private by design. Invisible by default.</p>
            </div>

            {/* Options */}
            <div className="space-y-3">
              <button
                onClick={handleCreateNew}
                className="w-full p-4 border border-hairline rounded-xl hover:border-muted transition-colors text-left group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">Create New Wallet</div>
                    <div className="text-sm text-muted mt-0.5">Generate a new recovery phrase</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted group-hover:text-ink transition-colors" />
                </div>
              </button>

              <button
                onClick={handleImport}
                className="w-full p-4 border border-hairline rounded-xl hover:border-muted transition-colors text-left group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium flex items-center gap-2">
                      <Import className="w-4 h-4" />
                      Import Wallet
                    </div>
                    <div className="text-sm text-muted mt-0.5">Use existing recovery phrase</div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted group-hover:text-ink transition-colors" />
                </div>
              </button>
            </div>
          </motion.div>
        )}

        {/* Step: Create Password */}
        {step === 'create-password' && (
          <motion.div
            key="create-password"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className="font-display text-xl font-medium">Create Password</h2>
              <p className="text-sm text-muted mt-2">This password encrypts your wallet on this device</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); clearError(); setLocalError(null); }}
                    placeholder="At least 8 characters"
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

              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); clearError(); setLocalError(null); }}
                  placeholder="Repeat password"
                  className="w-full px-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
                />
              </div>
            </div>

            {displayError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{displayError}</span>
              </div>
            )}

            <button
              onClick={handleCreatePassword}
              disabled={isLoading || !password || !confirmPassword}
              className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Wallet'
              )}
            </button>

            <button
              onClick={() => setStep('choice')}
              className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
            >
              Back
            </button>
          </motion.div>
        )}

        {/* Step: Show Recovery Phrase */}
        {step === 'show-phrase' && (
          <motion.div
            key="show-phrase"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className="font-display text-xl font-medium">Recovery Phrase</h2>
              <p className="text-sm text-muted mt-2">Write these words down and store them safely</p>
            </div>

            <div className="relative">
              <div className="grid grid-cols-3 gap-2 p-4 border border-hairline rounded-xl bg-ink/5">
                {mnemonic.split(' ').map((word, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-sm">
                    <span className="text-muted text-xs w-4">{i + 1}.</span>
                    <span className="font-mono">{word}</span>
                  </div>
                ))}
              </div>
              
              <button
                onClick={handleCopyPhrase}
                className="absolute top-2 right-2 p-2 rounded-lg hover:bg-ink/10 transition-colors"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-400" />
                ) : (
                  <Copy className="w-4 h-4 text-muted" />
                )}
              </button>
            </div>

            <div className="p-4 border border-yellow-500/30 rounded-xl bg-yellow-500/10">
              <p className="text-sm text-yellow-200/80">
                <strong className="text-yellow-200">Warning:</strong> Never share your recovery phrase. Anyone with these words can access your wallet.
              </p>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-hairline"
              />
              <span className="text-sm text-muted">
                I have written down my recovery phrase and stored it safely
              </span>
            </label>

            <button
              onClick={handleConfirmBackup}
              disabled={!confirmed}
              className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50"
            >
              Continue to Wallet
            </button>
          </motion.div>
        )}

        {/* Step: Import Phrase */}
        {step === 'import-phrase' && (
          <motion.div
            key="import-phrase"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className="font-display text-xl font-medium">Import Wallet</h2>
              <p className="text-sm text-muted mt-2">Enter your 12 or 24 word recovery phrase</p>
            </div>

            <div>
              <textarea
                value={importPhrase}
                onChange={(e) => { setImportPhrase(e.target.value); clearError(); setLocalError(null); }}
                placeholder="Enter your recovery phrase..."
                rows={4}
                className="w-full px-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm resize-none"
                autoFocus
              />
              <p className="text-xs text-muted mt-2">
                Words: {importPhrase.trim().split(/\s+/).filter(w => w).length}
              </p>
            </div>

            {displayError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{displayError}</span>
              </div>
            )}

            <button
              onClick={handleImportPhrase}
              disabled={!importPhrase.trim()}
              className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50"
            >
              Continue
            </button>

            <button
              onClick={() => setStep('choice')}
              className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
            >
              Back
            </button>
          </motion.div>
        )}

        {/* Step: Import Password */}
        {step === 'import-password' && (
          <motion.div
            key="import-password"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className="font-display text-xl font-medium">Set Password</h2>
              <p className="text-sm text-muted mt-2">Create a password to encrypt your wallet</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); clearError(); setLocalError(null); }}
                    placeholder="At least 8 characters"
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

              <div>
                <label className="block text-xs text-muted uppercase tracking-wider mb-2">Confirm Password</label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); clearError(); setLocalError(null); }}
                  placeholder="Repeat password"
                  className="w-full px-4 py-3 border border-hairline rounded-xl bg-transparent focus:border-muted focus:outline-none font-mono text-sm"
                />
              </div>
            </div>

            {displayError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-400/10 rounded-lg p-3">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{displayError}</span>
              </div>
            )}

            <button
              onClick={handleImportPassword}
              disabled={isLoading || !password || !confirmPassword}
              className="w-full py-3.5 bg-ink text-paper rounded-xl font-medium text-sm uppercase tracking-wider disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Importing...
                </>
              ) : (
                'Import Wallet'
              )}
            </button>

            <button
              onClick={() => setStep('import-phrase')}
              className="w-full py-2 text-sm text-muted hover:text-ink transition-colors"
            >
              Back
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
