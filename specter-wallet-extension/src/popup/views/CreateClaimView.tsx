import { useState } from 'react';
import { Gift, Copy, ArrowLeft, ExternalLink, Shield } from 'lucide-react';
import { SpecterLogo } from '../components/SpecterLogo';

interface Props {
  onBack: () => void;
}

type Step = 'form' | 'confirm' | 'creating' | 'success';

const DEFAULT_CLAIM_BASE_URL = 'https://bigspecter.vercel.app/claim';
const CLAIM_BASE_URL = (import.meta.env.VITE_CLAIM_BASE_URL || DEFAULT_CLAIM_BASE_URL).replace(/\/$/, '');
const CLAIM_API_BASE_URL = CLAIM_BASE_URL.endsWith('/claim')
  ? CLAIM_BASE_URL.slice(0, -'/claim'.length)
  : CLAIM_BASE_URL;

export function CreateClaimView({ onBack }: Props) {
  const [step, setStep] = useState<Step>('form');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const [, setClaimId] = useState('');
  const [claimUrl, setClaimUrl] = useState('');
  const [copied, setCopied] = useState(false);

  async function handleContinue() {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter an amount');
      return;
    }

    if (parseFloat(amount) < 0.001) {
      setError('Minimum amount is 0.001 SOL');
      return;
    }

    setError('');
    setStep('confirm');
  }

  async function handleCreate() {
    setStep('creating');
    setError('');

    try {
      // Get sender public key from extension
      const accountResponse = await chrome.runtime.sendMessage({ type: 'GET_ACCOUNT_INFO' });
      const senderPubkey = accountResponse.account?.publicKey;

      if (!senderPubkey) {
        throw new Error('No account found');
      }

      // Convert SOL to lamports
      const amountLamports = Math.floor(parseFloat(amount) * 1e9).toString();

      // Call the Specter API to create a claim
      const response = await fetch(`${CLAIM_API_BASE_URL}/api/claim/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amountLamports,
          creatorPubkey: senderPubkey,
          expiresInDays: 7,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create claim');
      }

      setClaimId(data.claim.id);
      setClaimUrl(data.claimUrl);
      setStep('success');
    } catch (err) {
      console.error('Create claim error:', err);
      setError(err instanceof Error ? err.message : 'Failed to create claim');
      setStep('confirm');
    }
  }

  async function copyClaimUrl() {
    await navigator.clipboard.writeText(claimUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function shareOnX() {
    const text = `I'm inviting you to Specter Wallet - private by design. Claim ${amount} SOL to get started.`;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(claimUrl)}`;
    window.open(shareUrl, '_blank');
  }

  if (step === 'form') {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center border-b border-hairline px-4 py-3">
          <button onClick={onBack} className="text-xs text-muted hover:text-ink flex items-center gap-1 uppercase tracking-wider">
            <ArrowLeft className="w-3 h-3" />
            Back
          </button>
          <h2 className="flex-1 text-center text-sm font-medium">Create Claim</h2>
          <div className="w-12" />
        </div>

        {/* Info */}
        <div className="p-4">
          <div className="border border-hairline rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <Gift className="w-4 h-4 opacity-60 mt-0.5" />
              <div>
                <h3 className="text-sm font-medium mb-1">Invite Anyone</h3>
                <p className="text-xs text-muted">
                  Create a claim link that anyone can use to receive SOL and join Specter.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <div className="flex-1 px-4">
          <div>
            <label className="mb-1.5 block text-xs text-muted uppercase tracking-wider">Amount (SOL)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-lg border border-hairline bg-transparent p-3 text-lg font-mono placeholder-muted focus:border-muted focus:outline-none"
              placeholder="0.00"
              step="0.001"
              min="0.001"
            />
          </div>

          {error && (
            <div className="mt-4 border border-hairline rounded-lg p-3 text-xs text-muted">
              {error}
            </div>
          )}
        </div>

        {/* Action */}
        <div className="border-t border-hairline p-4">
          <button
            onClick={handleContinue}
            className="w-full rounded-lg bg-ink text-paper p-3 text-sm font-medium transition hover:opacity-90"
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  if (step === 'confirm') {
    return (
      <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
        {/* Header */}
        <div className="flex items-center border-b border-hairline px-4 py-3">
          <button onClick={() => setStep('form')} className="text-xs text-muted hover:text-ink flex items-center gap-1 uppercase tracking-wider">
            <ArrowLeft className="w-3 h-3" />
            Back
          </button>
          <h2 className="flex-1 text-center text-sm font-medium">Confirm</h2>
          <div className="w-12" />
        </div>

        {/* Summary */}
        <div className="flex-1 p-4">
          <div className="border border-hairline rounded-lg p-6">
            <div className="text-center">
              <div className="text-3xl font-mono font-medium">
                {amount} SOL
              </div>
              <div className="mt-1 text-xs text-muted uppercase tracking-wider">will be claimable</div>
            </div>
            
            <div className="mt-6 pt-4 border-t border-hairline space-y-2 text-xs">
              <div className="flex justify-between text-muted">
                <span>Amount</span>
                <span className="font-mono">{amount} SOL</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Network fee</span>
                <span className="font-mono">~0.003 SOL</span>
              </div>
              <div className="flex justify-between font-medium pt-2 border-t border-hairline">
                <span>Total</span>
                <span className="font-mono">{(parseFloat(amount) + 0.003).toFixed(4)} SOL</span>
              </div>
            </div>
          </div>

          <div className="mt-4 border border-hairline rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Shield className="w-4 h-4 opacity-60 mt-0.5" />
              <p className="text-xs text-muted">
                When claimed, funds are automatically shielded for privacy.
              </p>
            </div>
          </div>

          {error && (
            <div className="mt-4 border border-hairline rounded-lg p-3 text-xs text-muted">
              {error}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="border-t border-hairline p-4">
          <button
            onClick={handleCreate}
            className="w-full rounded-lg bg-ink text-paper p-3 text-sm font-medium transition hover:opacity-90"
          >
            Create Claim Link
          </button>
        </div>
      </div>
    );
  }

  if (step === 'creating') {
    return (
      <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-6 bg-paper text-ink">
        <SpecterLogo className="w-12 h-12 opacity-50 animate-ghost-flicker mb-4" />
        <div className="text-sm text-muted">Creating claim...</div>
      </div>
    );
  }

  // Success
  return (
    <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
      {/* Header */}
      <div className="flex items-center justify-center border-b border-hairline px-4 py-3">
        <h2 className="text-sm font-medium">Claim Created</h2>
      </div>

      {/* Success Content */}
      <div className="flex-1 p-4">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-hairline rounded-full">
            <span className="text-lg">✓</span>
          </div>
          <div className="mt-4 text-lg font-mono font-medium">
            {amount} SOL
          </div>
          <div className="text-xs text-muted uppercase tracking-wider mt-1">ready to claim</div>
        </div>

        <div className="border border-hairline rounded-lg p-4">
          <div className="mb-2 text-xs text-muted uppercase tracking-wider">Claim Link</div>
          <div className="break-all rounded border border-hairline p-2.5 text-xs font-mono text-muted">
            {claimUrl}
          </div>
          <button
            onClick={copyClaimUrl}
            className="mt-3 w-full border border-hairline rounded-lg py-2.5 text-xs font-medium hover:border-muted transition-colors flex items-center justify-center gap-2"
          >
            <Copy className="w-3 h-3" />
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
        </div>

        <button
          onClick={shareOnX}
          className="mt-4 w-full border border-hairline rounded-lg py-3 text-xs font-medium hover:border-muted transition-colors flex items-center justify-center gap-2"
        >
          <ExternalLink className="w-3 h-3" />
          Share on X
        </button>

        <div className="mt-4 border border-hairline rounded-lg p-4 text-xs text-muted">
          <p className="font-medium text-ink mb-2">Next steps:</p>
          <ol className="list-inside list-decimal space-y-1">
            <li>Share the link with anyone</li>
            <li>They install Specter Wallet</li>
            <li>They claim and funds are auto-shielded</li>
          </ol>
        </div>
      </div>

      {/* Action */}
      <div className="border-t border-hairline p-4">
        <button
          onClick={onBack}
          className="w-full border border-hairline rounded-lg p-3 text-sm font-medium hover:border-muted transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
}
