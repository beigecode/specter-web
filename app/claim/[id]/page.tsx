'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Gift, Shield, ExternalLink, Copy, Check, AlertCircle, Loader2 } from 'lucide-react';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { isSpecterInstalled } from '@/src/lib/wallet-adapters';
import { LAMPORTS_PER_SOL } from '@solana/web3.js';
import Image from 'next/image';

interface ClaimData {
  id: string;
  amountLamports: string;
  status: 'CREATED' | 'FUNDED' | 'CLAIMED' | 'EXPIRED';
  expiresAt: string;
  createdAt: string;
  isExpired: boolean;
  isClaimed: boolean;
}

type ClaimStep = 'loading' | 'view' | 'install' | 'connect' | 'verify' | 'claiming' | 'success' | 'error';

export default function ClaimPage() {
  const params = useParams();
  const claimId = params.id as string;
  
  const { connected, publicKey, signMessage, wallet } = useWallet();
  
  const [step, setStep] = useState<ClaimStep>('loading');
  const [claim, setClaim] = useState<ClaimData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [claimTxSig, setClaimTxSig] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Check if connected wallet is Specter
  const isSpecterWallet = wallet?.adapter?.name === 'Specter';

  // Fetch claim data
  useEffect(() => {
    async function fetchClaim() {
      try {
        const response = await fetch(`/api/claim/${claimId}`);
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch claim');
        }
        
        setClaim(data.claim);
        
        // Determine initial step
        if (data.claim.isClaimed) {
          setStep('success');
        } else if (data.claim.isExpired) {
          setStep('error');
          setError('This claim has expired');
        } else {
          setStep('view');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load claim');
        setStep('error');
      }
    }
    
    if (claimId) {
      fetchClaim();
    }
  }, [claimId]);

  // Format amount for display
  const formatAmount = (lamports: string) => {
    const sol = parseInt(lamports) / LAMPORTS_PER_SOL;
    return sol.toFixed(4);
  };

  // Format date for display
  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Handle claim button click
  const handleClaimClick = () => {
    if (!isSpecterInstalled()) {
      setStep('install');
    } else if (!connected) {
      setStep('connect');
    } else if (!isSpecterWallet) {
      setStep('connect');
    } else {
      handleStartClaim();
    }
  };

  // Start the claim process
  const handleStartClaim = async () => {
    if (!publicKey || !signMessage) {
      setError('Wallet not connected properly');
      return;
    }

    setStep('claiming');
    setError(null);

    try {
      // 1. Start verification (get nonce)
      const verifyResponse = await fetch(`/api/claim/${claimId}/verify`, {
        method: 'POST',
      });
      const verifyData = await verifyResponse.json();
      
      if (!verifyResponse.ok) {
        throw new Error(verifyData.error || 'Failed to start verification');
      }

      const { verificationId, nonce } = verifyData;

      // 2. For demo, we'll skip X OAuth and use a placeholder
      // In production, redirect to X OAuth, get xUserId
      const xUserId = `demo_user_${Date.now()}`;
      const xHandle = 'demo_user';

      // 3. Sign the claim message with Specter wallet
      const message = `SpecterClaim:${claimId}:${xUserId}:${nonce}`;
      const messageBytes = new TextEncoder().encode(message);
      const signature = await signMessage(messageBytes);
      const signedMessage = Buffer.from(signature).toString('base64');

      // 4. Finalize the claim
      const finalizeResponse = await fetch(`/api/claim/${claimId}/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          xUserId,
          xHandle,
          claimantPubkey: publicKey.toBase58(),
          signedMessage,
          nonce,
          verificationId,
        }),
      });
      const finalizeData = await finalizeResponse.json();

      if (!finalizeResponse.ok) {
        throw new Error(finalizeData.error || 'Failed to finalize claim');
      }

      setClaimTxSig(finalizeData.claimTxSig);
      setStep('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to claim');
      setStep('view');
    }
  };

  // Copy claim link
  const copyClaimLink = async () => {
    const url = window.location.href;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Share on X
  const shareOnX = () => {
    const amount = claim ? formatAmount(claim.amountLamports) : '0';
    const text = `I just claimed ${amount} SOL with Specter Wallet. Private by design. 👻`;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(window.location.href)}`;
    window.open(shareUrl, '_blank');
  };

  // Loading state
  if (step === 'loading') {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-center">
          <Image 
            src="/specter.png" 
            alt="Specter" 
            width={48} 
            height={48} 
            className="mx-auto opacity-50 animate-ghost-flicker"
          />
          <p className="mt-4 text-muted text-sm">Loading claim...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (step === 'error' && !claim) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center p-4">
        <div className="max-w-md w-full border border-hairline rounded-lg p-8 text-center">
          <AlertCircle className="w-10 h-10 text-muted mx-auto" />
          <h1 className="mt-4 text-lg font-medium text-ink">Claim Not Found</h1>
          <p className="mt-2 text-sm text-muted">{error || 'This claim does not exist or has been removed.'}</p>
          <a 
            href="/"
            className="mt-6 inline-block text-sm text-muted hover:text-ink underline underline-offset-2"
          >
            ← Back to Specter
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        {/* Header */}
        <div className="text-center mb-8">
          <Image 
            src="/specter.png" 
            alt="Specter" 
            width={48} 
            height={48} 
            className="mx-auto opacity-70"
          />
          <h1 className="mt-4 text-lg font-medium text-ink tracking-wide">SPECTER</h1>
          <p className="text-sm text-muted">Private by design</p>
        </div>

        {/* Claim Card */}
        <div className="border border-hairline rounded-lg overflow-hidden">
          {/* Amount Display */}
          <div className="p-8 text-center border-b border-hairline">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-hairline rounded-full text-muted mb-4">
              <Gift className="w-3 h-3" />
              <span className="text-xs font-medium uppercase tracking-wider">Claim Available</span>
            </div>
            
            <div className="text-4xl font-mono font-medium text-ink">
              {claim ? formatAmount(claim.amountLamports) : '0'}
            </div>
            <div className="text-sm text-muted mt-1">SOL</div>
            
            {claim && (
              <p className="mt-4 text-xs text-muted">
                Expires {formatDate(claim.expiresAt)}
              </p>
            )}
          </div>

          {/* Content */}
          <div className="p-6">
            {/* View Step - Show claim details */}
            {step === 'view' && (
              <div className="space-y-4">
                <div className="border border-hairline rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Shield className="w-4 h-4 text-muted mt-0.5" />
                    <div>
                      <h3 className="text-sm font-medium text-ink">Privacy by Default</h3>
                      <p className="text-xs text-muted mt-1">
                        When you claim, your funds are automatically shielded.
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleClaimClick}
                  className="w-full py-3 px-4 bg-ink text-paper font-medium rounded-lg transition hover:opacity-90 flex items-center justify-center gap-2"
                >
                  <Gift className="w-4 h-4" />
                  Claim with Specter Wallet
                </button>

                <p className="text-center text-xs text-muted">
                  Requires Specter Wallet extension
                </p>
              </div>
            )}

            {/* Install Step */}
            {step === 'install' && (
              <div className="space-y-4">
                <div className="border border-hairline rounded-lg p-4">
                  <h3 className="text-sm font-medium text-ink">Install Specter Wallet</h3>
                  <p className="text-xs text-muted mt-1">
                    You need Specter Wallet to claim. It's a privacy-first browser wallet for Solana.
                  </p>
                </div>

                <a
                  href="https://chrome.google.com/webstore/detail/specter-wallet"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 bg-ink text-paper font-medium rounded-lg transition hover:opacity-90 flex items-center justify-center gap-2"
                >
                  Install from Chrome Web Store
                  <ExternalLink className="w-4 h-4" />
                </a>

                <button
                  onClick={() => setStep('view')}
                  className="w-full py-2 text-muted hover:text-ink text-xs"
                >
                  ← Back
                </button>
              </div>
            )}

            {/* Connect Step */}
            {step === 'connect' && (
              <div className="space-y-4">
                <div className="border border-hairline rounded-lg p-4">
                  <h3 className="text-sm font-medium text-ink">Connect Specter Wallet</h3>
                  <p className="text-xs text-muted mt-1">
                    {!connected 
                      ? 'Connect your Specter Wallet to claim.'
                      : 'Please connect with Specter Wallet (not other wallets).'}
                  </p>
                </div>

                <div className="flex justify-center">
                  <WalletMultiButton />
                </div>

                {connected && !isSpecterWallet && (
                  <p className="text-center text-xs text-muted">
                    Please disconnect and connect with Specter Wallet
                  </p>
                )}

                {connected && isSpecterWallet && (
                  <button
                    onClick={handleStartClaim}
                    className="w-full py-3 px-4 bg-ink text-paper font-medium rounded-lg transition hover:opacity-90"
                  >
                    Continue to Claim
                  </button>
                )}

                <button
                  onClick={() => setStep('view')}
                  className="w-full py-2 text-muted hover:text-ink text-xs"
                >
                  ← Back
                </button>
              </div>
            )}

            {/* Claiming Step */}
            {step === 'claiming' && (
              <div className="py-8 text-center">
                <Loader2 className="w-8 h-8 text-muted mx-auto animate-spin" />
                <h3 className="mt-4 text-sm font-medium text-ink">Claiming...</h3>
                <p className="text-xs text-muted mt-2">
                  Please approve the signature request.
                </p>
              </div>
            )}

            {/* Success Step */}
            {step === 'success' && (
              <div className="space-y-4">
                <div className="text-center py-4">
                  <div className="w-12 h-12 border border-hairline rounded-full flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5 text-ink" />
                  </div>
                  <h3 className="mt-4 text-lg font-medium text-ink">Claimed!</h3>
                  <p className="text-xs text-muted mt-2">
                    Your funds are being shielded for privacy.
                  </p>
                </div>

                {claimTxSig && (
                  <a
                    href={`https://solscan.io/tx/${claimTxSig}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block w-full py-2 px-4 border border-hairline hover:border-muted rounded-lg text-center text-xs text-muted transition-colors"
                  >
                    View Transaction
                    <ExternalLink className="inline w-3 h-3 ml-1" />
                  </a>
                )}

                <div className="border border-hairline rounded-lg p-4">
                  <h4 className="text-sm font-medium text-ink">Share the love</h4>
                  <p className="text-xs text-muted mt-1">
                    Create your own claim and invite others to Specter.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={shareOnX}
                      className="flex-1 py-2 px-3 border border-hairline hover:border-muted rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1"
                    >
                      Share on X
                    </button>
                    <button
                      onClick={copyClaimLink}
                      className="flex-1 py-2 px-3 border border-hairline hover:border-muted rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1"
                    >
                      {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {copied ? 'Copied!' : 'Copy Link'}
                    </button>
                  </div>
                </div>

                <a
                  href="/"
                  className="block w-full py-3 px-4 bg-ink text-paper font-medium rounded-lg transition hover:opacity-90 text-center"
                >
                  Create Your Own Claim
                </a>
              </div>
            )}

            {/* Error Display */}
            {error && step !== 'error' && (
              <div className="mt-4 border border-hairline rounded-lg p-3">
                <p className="text-xs text-muted">{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center">
          <p className="text-xs text-muted">
            Powered by Specter • Private by design
          </p>
        </div>
      </div>
    </div>
  );
}
