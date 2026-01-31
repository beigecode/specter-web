'use client';

import { useState } from 'react';
import { Shield, Loader2, Lock, Check, ArrowRight, Wallet, Eye, EyeOff } from 'lucide-react';
import type { WizardMachine, WizardState } from '@/src/core/mocat';
import { LAMPORTS_PER_SOL } from '@/src/core/mocat';

interface StepShieldProps {
  machine: WizardMachine;
  state: WizardState;
  onComplete: () => void;
}

export function StepShield({ machine, state, onComplete }: StepShieldProps) {
  const [loading, setLoading] = useState(false);
  
  const fundingReceipt = state.receipts.funding;
  const shieldReceipt = state.receipts.shield;
  const deployerReceipt = state.receipts.deployer;

  const handleShield = async () => {
    setLoading(true);
    try {
      await machine.handleShield();
      onComplete();
    } catch (error) {
      console.error('Shield error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Determine current sub-step
  const currentSubStep = !fundingReceipt ? 'fund' : !shieldReceipt ? 'shield' : 'complete';

  return (
    <div className="space-y-6">
      {/* Info Card */}
      <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center">
            <Shield className="w-6 h-6 text-ink" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-ink">Privacy Shield</h3>
            <p className="text-sm text-muted">Break the transaction graph with zero-knowledge proofs</p>
          </div>
        </div>

        {/* Privacy Flow Diagram */}
        <div className="bg-paper/50 rounded-lg p-4 mb-6">
          <h4 className="text-sm font-medium text-ink mb-4 flex items-center gap-2">
            <Lock className="w-4 h-4 text-muted" />
            Privacy Flow
          </h4>
          
          <div className="flex items-center justify-between text-xs gap-2">
            {/* Step 1: Main Wallet */}
            <div className={`flex-1 p-3 rounded-lg border ${currentSubStep === 'fund' ? 'border-ink bg-ink/10' : 'border-hairline'}`}>
              <Wallet className="w-4 h-4 mb-1 text-muted" />
              <p className="font-medium">Main Wallet</p>
              <p className="text-muted">Your connected wallet</p>
            </div>
            
            <ArrowRight className="w-4 h-4 text-muted flex-shrink-0" />
            
            {/* Step 2: Shield Wallet */}
            <div className={`flex-1 p-3 rounded-lg border ${fundingReceipt && !shieldReceipt ? 'border-ink bg-ink/10' : 'border-hairline'}`}>
              <Eye className="w-4 h-4 mb-1 text-muted" />
              <p className="font-medium">Shield Wallet</p>
              <p className="text-muted">Intermediate (visible)</p>
            </div>
            
            <ArrowRight className="w-4 h-4 text-muted flex-shrink-0" />
            
            {/* Step 3: Privacy Pool */}
            <div className={`flex-1 p-3 rounded-lg border ${shieldReceipt ? 'border-ink bg-ink/10' : 'border-hairline'}`}>
              <Lock className="w-4 h-4 mb-1 text-muted" />
              <p className="font-medium">Privacy Pool</p>
              <p className="text-muted">ZK Shielded</p>
            </div>
            
            <ArrowRight className="w-4 h-4 text-muted flex-shrink-0" />
            
            {/* Step 4: Deployer */}
            <div className="flex-1 p-3 rounded-lg border border-hairline">
              <EyeOff className="w-4 h-4 mb-1 text-muted" />
              <p className="font-medium">Deployer</p>
              <p className="text-muted">No visible link</p>
            </div>
          </div>
        </div>

        {/* Progress */}
        {loading && (
          <div className="bg-ink/5 border border-ink/20 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-3 mb-2">
              <Loader2 className="w-4 h-4 animate-spin text-ink" />
              <span className="text-sm font-medium text-ink">
                {state.progress < 50 ? 'Funding shield wallet...' : 'Depositing to Privacy Cash...'}
              </span>
            </div>
            <div className="h-2 bg-hairline rounded-full overflow-hidden">
              <div 
                className="h-full bg-ink transition-all duration-300"
                style={{ width: `${state.progress}%` }}
              />
            </div>
            <p className="text-xs text-muted mt-2">
              {state.progress < 50 
                ? 'Please approve the transaction in your wallet'
                : 'This may take 30-60 seconds'
              }
            </p>
          </div>
        )}

        {/* Deployer Created */}
        {deployerReceipt && (
          <div className="bg-ink/5 border border-ink/20 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Check className="w-4 h-4 text-ink" />
              <span className="text-sm font-medium text-ink">Deployer Created</span>
            </div>
            <p className="text-xs text-muted font-mono break-all">
              {deployerReceipt.publicKey}
            </p>
          </div>
        )}

        {/* Funding Receipt */}
        {fundingReceipt && (
          <div className="bg-ink/5 border border-ink/20 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2 mb-2">
              <Check className="w-4 h-4 text-ink" />
              <span className="text-sm font-medium text-ink">Shield Wallet Funded</span>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Transaction</span>
                {fundingReceipt.signature ? (
                  <a 
                    href={`https://solscan.io/tx/${fundingReceipt.signature}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink font-mono hover:underline"
                  >
                    {fundingReceipt.signature.slice(0, 8)}...
                  </a>
                ) : (
                  <span className="text-ink font-mono">Confirmed</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Success */}
      {shieldReceipt && (
        <div className="bg-ink/5 border border-ink/20 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <Check className="w-5 h-5 text-ink" />
            <h4 className="font-medium text-ink">Shield Complete</h4>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Amount Shielded</span>
              <span className="text-ink font-mono">
                {shieldReceipt.amountLamports 
                  ? (parseInt(shieldReceipt.amountLamports) / LAMPORTS_PER_SOL).toFixed(6) 
                  : '~0.07'} SOL
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Transaction</span>
              {shieldReceipt.depositSignature && !shieldReceipt.depositSignature.startsWith('deposit-') ? (
                <a 
                  href={`https://solscan.io/tx/${shieldReceipt.depositSignature}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink font-mono hover:underline"
                >
                  {shieldReceipt.depositSignature.slice(0, 8)}...
                </a>
              ) : (
                <span className="text-ink font-mono">Confirmed ✓</span>
              )}
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Commitment</span>
              <span className="text-ink font-mono">
                {shieldReceipt.commitment 
                  ? shieldReceipt.commitment.slice(0, 16) + '...'
                  : 'Generated ✓'}
              </span>
            </div>
          </div>
          
          <div className="mt-4 p-3 bg-hairline/30 rounded-lg">
            <p className="text-xs text-muted">
              ✓ Your SOL is now in the privacy pool. The next step will withdraw it to your deployer wallet using ZK proofs—with no visible connection to your main wallet.
            </p>
          </div>
        </div>
      )}

      {/* Action */}
      {!shieldReceipt && (
        <button
          onClick={handleShield}
          disabled={loading}
          className="w-full py-4 px-4 bg-ink text-paper font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 text-lg glow"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Shield className="w-5 h-5" />
              Start Privacy Shield
            </>
          )}
        </button>
      )}

      {/* Warning */}
      <div className="bg-hairline/30 border border-hairline rounded-lg p-4">
        <p className="text-sm text-muted">
          <strong className="text-ink">Important:</strong> This will create two transactions: one to fund the shield wallet, 
          and one to deposit into the Privacy Cash pool. You&apos;ll need to approve the first transaction in your wallet.
        </p>
      </div>
    </div>
  );
}
