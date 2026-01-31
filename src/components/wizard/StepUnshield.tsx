'use client';

import { useState } from 'react';
import { ArrowDownToLine, Loader2, Check, Shield } from 'lucide-react';
import type { WizardMachine, WizardState } from '@/src/core/mocat';
import { LAMPORTS_PER_SOL } from '@/src/core/mocat';

interface StepUnshieldProps {
  machine: WizardMachine;
  state: WizardState;
  onComplete: () => void;
}

export function StepUnshield({ machine, state, onComplete }: StepUnshieldProps) {
  const [loading, setLoading] = useState(false);
  
  const unshieldReceipt = state.receipts.unshield;
  const deployerReceipt = state.receipts.deployer;

  const handleUnshield = async () => {
    setLoading(true);
    try {
      await machine.handleUnshield();
      onComplete();
    } catch (error) {
      console.error('Unshield error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Info Card */}
      <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center">
            <ArrowDownToLine className="w-6 h-6 text-ink" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-ink">Unshield to Deployer</h3>
            <p className="text-sm text-muted">Withdraw funds to your deployer wallet</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Flow visualization */}
          <div className="bg-paper/50 rounded-lg p-4">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-muted" />
                <span className="text-muted">Privacy Pool</span>
              </div>
              <div className="flex-1 mx-4 border-t border-dashed border-hairline relative">
                <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-paper px-2 text-xs text-muted">
                  ZK Proof
                </span>
              </div>
              <div className="text-right">
                <span className="text-ink font-mono text-xs">
                  {deployerReceipt?.publicKey ? `${deployerReceipt.publicKey.slice(0, 8)}...` : 'N/A'}
                </span>
                <p className="text-xs text-muted">Deployer</p>
              </div>
            </div>
          </div>

          {/* Privacy Note */}
          <div className="bg-hairline/30 border border-hairline rounded-lg p-3">
            <p className="text-xs text-muted">
              <strong className="text-ink">Privacy Protected:</strong> The ZK proof verifies you own the shielded funds 
              without revealing which deposit they came from.
            </p>
          </div>

          {/* Progress */}
          {loading && (
            <div className="bg-ink/5 border border-ink/20 rounded-lg p-4">
              <div className="flex items-center gap-3 mb-2">
                <Loader2 className="w-4 h-4 animate-spin text-ink" />
                <span className="text-sm font-medium text-ink">
                  {state.progress < 50 ? 'Generating ZK proof...' : 'Submitting withdrawal...'}
                </span>
              </div>
              <div className="h-2 bg-hairline rounded-full overflow-hidden">
                <div 
                  className="h-full bg-ink transition-all duration-300"
                  style={{ width: `${state.progress}%` }}
                />
              </div>
              <p className="text-xs text-muted mt-2">
                ZK proof generation may take 30-60 seconds. This proves ownership without revealing the source.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Success */}
      {unshieldReceipt && (
        <div className="bg-ink/5 border border-ink/20 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-5 h-5 text-ink" />
            <h4 className="font-medium text-ink">Unshield Complete</h4>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Amount Withdrawn</span>
              <span className="text-ink font-mono">
                {(parseInt(unshieldReceipt.amountLamports) / LAMPORTS_PER_SOL).toFixed(6)} SOL
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Recipient</span>
              <span className="text-ink font-mono">
                {unshieldReceipt.to ? `${unshieldReceipt.to.slice(0, 8)}...${unshieldReceipt.to.slice(-6)}` : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Transaction</span>
              {unshieldReceipt.withdrawSignature && !unshieldReceipt.withdrawSignature.startsWith('withdraw-') ? (
                <a 
                  href={`https://solscan.io/tx/${unshieldReceipt.withdrawSignature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink font-mono hover:underline"
                >
                  {unshieldReceipt.withdrawSignature.slice(0, 8)}...
                </a>
              ) : (
                <span className="text-ink font-mono">Confirmed ✓</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Status</span>
              <span className="text-ink">{unshieldReceipt.status}</span>
            </div>
          </div>
        </div>
      )}

      {/* Action */}
      {!unshieldReceipt && (
        <button
          onClick={handleUnshield}
          disabled={loading}
          className="w-full py-4 px-4 bg-ink text-paper font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-lg glow"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Unshielding...
            </>
          ) : (
            <>
              <ArrowDownToLine className="w-5 h-5" />
              Unshield to Deployer
            </>
          )}
        </button>
      )}

      {/* Info */}
      <div className="text-center text-sm text-muted">
        <p>
          Once complete, your deployer will have the SOL needed to create your token
        </p>
      </div>
    </div>
  );
}
