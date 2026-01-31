'use client';

import { useState } from 'react';
import { Send, Loader2, Check, Zap, Globe } from 'lucide-react';
import type { WizardMachine, WizardState } from '@/src/core/mocat';

interface StepSubmitProps {
  machine: WizardMachine;
  state: WizardState;
  onComplete: () => void;
}

export function StepSubmit({ machine, state, onComplete }: StepSubmitProps) {
  const [loading, setLoading] = useState(false);
  const [useJito, setUseJito] = useState(true);
  
  const submitReceipt = state.receipts.submit;
  const pumpfunReceipt = state.receipts.pumpfun;

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await machine.handleSubmit(useJito);
      onComplete();
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!pumpfunReceipt) {
    return (
      <div className="space-y-6">
        <div className="bg-hairline/30 border border-hairline rounded-xl p-6 text-center">
          <p className="text-muted">
            No transaction to submit. Please build a token first.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Submit Options */}
      <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-ink/20 flex items-center justify-center">
            <Send className="w-6 h-6 text-ink" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-ink">Submit Transaction</h3>
            <p className="text-sm text-muted">Choose how to submit your transaction</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Transaction Preview */}
          <div className="bg-paper/50 rounded-lg p-4">
            <h4 className="text-sm font-medium text-ink mb-2">Transaction Details</h4>
            <div className="space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">Action</span>
                <span className="text-ink">Create Token on Pump.fun</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Mint</span>
                <span className="text-ink font-mono">
                  {pumpfunReceipt.mintAddress ? `${pumpfunReceipt.mintAddress.slice(0, 8)}...` : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Submit Method */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-ink">
              Submit Method
            </label>
            
            <button
              onClick={() => setUseJito(true)}
              className={`w-full p-4 rounded-lg border transition-colors text-left ${
                useJito 
                  ? 'border-ink bg-ink/10' 
                  : 'border-hairline hover:border-hairline/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <Zap className={`w-5 h-5 ${useJito ? 'text-ink' : 'text-muted'}`} />
                <div>
                  <p className={`font-medium ${useJito ? 'text-ink' : 'text-muted'}`}>
                    Jito Bundle (Recommended)
                  </p>
                  <p className="text-xs text-muted">
                    Fast MEV-protected submission with priority
                  </p>
                </div>
              </div>
            </button>

            <button
              onClick={() => setUseJito(false)}
              className={`w-full p-4 rounded-lg border transition-colors text-left ${
                !useJito 
                  ? 'border-ink bg-ink/10' 
                  : 'border-hairline hover:border-hairline/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <Globe className={`w-5 h-5 ${!useJito ? 'text-ink' : 'text-muted'}`} />
                <div>
                  <p className={`font-medium ${!useJito ? 'text-ink' : 'text-muted'}`}>
                    Direct RPC
                  </p>
                  <p className="text-xs text-muted">
                    Standard transaction submission
                  </p>
                </div>
              </div>
            </button>
          </div>

          {/* Progress */}
          {loading && (
            <div className="bg-ink/10 border border-ink/20 rounded-lg p-4">
              <div className="flex items-center gap-3">
                <Loader2 className="w-4 h-4 animate-spin text-ink" />
                <span className="text-sm font-medium text-ink">
                  Submitting transaction...
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Success */}
      {submitReceipt && (
        <div className="bg-ink/10 border border-ink/20 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-5 h-5 text-ink" />
            <h4 className="font-medium text-ink">Transaction Submitted</h4>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Method</span>
              <span className="text-ink">{submitReceipt.method === 'jito' ? 'Jito Bundle' : 'Direct RPC'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Signature</span>
              {submitReceipt.signature ? (
                <a 
                  href={`https://solscan.io/tx/${submitReceipt.signature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink font-mono hover:underline"
                >
                  {submitReceipt.signature.slice(0, 12)}...
                </a>
              ) : (
                <span className="text-ink font-mono">Confirmed ✓</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Status</span>
              <span className="text-ink">{submitReceipt.status}</span>
            </div>
          </div>
        </div>
      )}

      {/* Action */}
      {!submitReceipt && (
        <button
          onClick={handleSubmit}
          disabled={loading}
          className="w-full py-3 px-4 bg-ink text-paper font-medium rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              Submit Transaction
            </>
          )}
        </button>
      )}
    </div>
  );
}
