'use client';

import { useState } from 'react';
import { Calculator, Loader2, AlertCircle, Check, Info } from 'lucide-react';
import type { WizardMachine, WizardState } from '@/src/core/mocat';
import { LAMPORTS_PER_SOL, config } from '@/src/core/mocat';

interface StepQuoteProps {
  machine: WizardMachine;
  state: WizardState;
  onComplete: () => void;
}

// Recommended amounts based on actual costs:
// - Pump.fun creation: ~0.02 SOL
// - Token account rent: ~0.008 SOL
// - Privacy Cash deposit fees + rent: ~0.005 SOL
// - Privacy Cash withdraw fees: ~0.001 SOL
// - Buffer for safety: ~0.006 SOL
// Minimum working: ~0.04 SOL, recommended: 0.06+ SOL
const QUICK_AMOUNTS = [0.05, 0.06, 0.08, 0.1];
const DEFAULT_AMOUNT = config.defaultShieldAmount; // 0.06 SOL
const MIN_AMOUNT = 0.04; // Absolute minimum for Pump.fun creation + all fees

export function StepQuote({ machine, state, onComplete }: StepQuoteProps) {
  const [loading, setLoading] = useState(false);
  const [shieldAmount, setShieldAmount] = useState(DEFAULT_AMOUNT);
  
  const quoteReceipt = state.receipts.quote;
  const stepState = state.steps.quote;

  const handleCheckBalance = async () => {
    if (shieldAmount < MIN_AMOUNT) {
      alert(`Minimum shield amount is ${MIN_AMOUNT} SOL for Pump.fun token creation.`);
      return;
    }
    
    setLoading(true);
    try {
      machine.setShieldAmount(shieldAmount);
      await machine.handleQuote();
      onComplete();
    } catch (error) {
      console.error('Quote error:', error);
    } finally {
      setLoading(false);
    }
  };

  const isAmountTooLow = shieldAmount < MIN_AMOUNT;

  return (
    <div className="space-y-6">
      {/* Amount Input */}
      <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center">
            <Calculator className="w-6 h-6 text-ink" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-ink">Shield Amount</h3>
            <p className="text-sm text-muted">Amount of SOL to shield for token creation</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Amount input */}
          <div>
            <label className="block text-sm font-medium text-ink mb-2">
              Amount (SOL)
            </label>
            <div className="relative">
              <input
                type="number"
                value={shieldAmount}
                onChange={(e) => setShieldAmount(parseFloat(e.target.value) || 0)}
                min={MIN_AMOUNT}
                max={1}
                step={0.005}
                className={`w-full bg-paper border rounded-lg px-4 py-3 text-ink focus:outline-none focus:ring-2 focus:ring-ink/30 ${
                  isAmountTooLow ? 'border-red-500' : 'border-hairline'
                }`}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted">
                SOL
              </span>
            </div>
            {isAmountTooLow ? (
              <p className="text-xs text-red-400 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                Minimum {MIN_AMOUNT} SOL required for Pump.fun creation
              </p>
            ) : (
              <p className="text-xs text-muted mt-2">
                ✓ Covers Pump.fun fee (~0.02 SOL) + rent (~0.008 SOL) + buffer
              </p>
            )}
          </div>

          {/* Quick amounts */}
          <div className="flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((amt) => (
              <button
                key={amt}
                onClick={() => setShieldAmount(amt)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  shieldAmount === amt
                    ? 'bg-ink text-paper'
                    : 'bg-hairline text-muted hover:bg-hairline/80 hover:text-ink'
                }`}
              >
                {amt} SOL
              </button>
            ))}
          </div>

          {/* Cost breakdown */}
          <div className="bg-paper/50 rounded-lg p-4 text-sm">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-muted" />
              <span className="font-medium text-ink">Cost Breakdown</span>
            </div>
            <div className="space-y-1.5 text-muted">
              <div className="flex justify-between">
                <span>Pump.fun creation fee</span>
                <span className="font-mono">~0.020 SOL</span>
              </div>
              <div className="flex justify-between">
                <span>Token account rent</span>
                <span className="font-mono">~0.008 SOL</span>
              </div>
              <div className="flex justify-between">
                <span>Transaction fees</span>
                <span className="font-mono">~0.001 SOL</span>
              </div>
              <div className="flex justify-between">
                <span>Protocol fee (1%)</span>
                <span className="font-mono">~{(shieldAmount * 0.01).toFixed(4)} SOL</span>
              </div>
              <div className="border-t border-hairline pt-1.5 mt-1.5 flex justify-between font-medium text-ink">
                <span>Minimum Required</span>
                <span className="font-mono">~0.030 SOL</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quote Result */}
      {quoteReceipt && (
        <div className="bg-ink/5 border border-ink/20 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-5 h-5 text-ink" />
            <h4 className="font-medium text-ink">Balance Check Passed</h4>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Shield Amount</span>
              <span className="text-ink font-mono">
                {(parseInt(quoteReceipt.inputAmount) / LAMPORTS_PER_SOL).toFixed(4)} SOL
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">After Protocol Fee (1%)</span>
              <span className="text-ink font-mono">
                {((parseInt(quoteReceipt.inputAmount) / LAMPORTS_PER_SOL) * 0.99).toFixed(4)} SOL
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Error */}
      {stepState.error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-red-400">Insufficient Balance</p>
              <p className="text-sm text-red-300 mt-1">{stepState.error}</p>
            </div>
          </div>
        </div>
      )}

      {/* Action */}
      <button
        onClick={handleCheckBalance}
        disabled={loading || isAmountTooLow}
        className="w-full py-4 px-4 bg-ink text-paper font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-lg glow"
      >
        {loading ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Checking Balance...
          </>
        ) : (
          'Check Balance & Continue'
        )}
      </button>

      {/* Warning about recovery */}
      <div className="bg-hairline/30 border border-hairline rounded-lg p-4">
        <p className="text-sm text-muted">
          <strong className="text-ink">Note:</strong> If anything fails, you can recover your funds from the Privacy Cash pool 
          back to your wallet. Your SOL is never lost.
        </p>
      </div>
    </div>
  );
}
