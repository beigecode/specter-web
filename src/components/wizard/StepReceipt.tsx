'use client';

import { Receipt, ExternalLink, Download, Copy, Check, Rocket, Key, Wallet } from 'lucide-react';
import { useState } from 'react';
import bs58 from 'bs58';
import type { WizardMachine, WizardState } from '@/src/core/mocat';
import { LAMPORTS_PER_SOL, getPumpfunUrl, getSolscanTxUrl, getSolscanTokenUrl } from '@/src/core/mocat';

interface StepReceiptProps {
  machine: WizardMachine;
  state: WizardState;
  onReset: () => void;
}

// Safe helper for slicing strings that might be undefined
const safeSlice = (str: string | undefined, start: number, end?: number): string => {
  if (!str) return 'N/A';
  return str.slice(start, end);
};

// Check if a signature is a real on-chain signature or internal tracking ID
const isRealSignature = (sig: string | undefined): boolean => {
  if (!sig) return false;
  return !sig.startsWith('deposit-') && !sig.startsWith('withdraw-') && sig.length > 20;
};

export function StepReceipt({ machine, state, onReset }: StepReceiptProps) {
  const [copied, setCopied] = useState<string | null>(null);
  const { receipts } = state;

  const handleCopy = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDownloadCertificate = () => {
    machine.downloadDeployerCertificate();
  };

  const CopyButton = ({ text, id }: { text: string; id: string }) => (
    <button
      onClick={() => handleCopy(text, id)}
      className="p-1 hover:bg-hairline rounded transition-colors"
    >
      {copied === id ? (
        <Check className="w-3 h-3 text-ink" />
      ) : (
        <Copy className="w-3 h-3 text-muted" />
      )}
    </button>
  );

  return (
    <div className="space-y-6">
      {/* Success Banner */}
      <div className="bg-gradient-to-r from-ink/20 to-emerald-500/20 border border-ink/30 rounded-xl p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-ink/20 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-ink" />
        </div>
        <h2 className="text-2xl font-display font-semibold text-ink mb-2">
          Token Created Successfully!
        </h2>
        <p className="text-muted">
          Your privacy-protected token is now live on Pump.fun
        </p>
      </div>

      {/* Receipt Details */}
      <div className="bg-hairline/30 border border-hairline rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline flex items-center gap-3">
          <Receipt className="w-5 h-5 text-ink" />
          <h3 className="font-medium text-ink">Transaction Receipt</h3>
        </div>

        <div className="divide-y divide-hairline">
          {/* Shield Receipt */}
          {receipts.shield && (
            <div className="px-6 py-4">
              <h4 className="text-sm font-medium text-muted mb-2">Shield (Deposit)</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Amount</span>
                  <span className="text-ink font-mono">
                    {(parseInt(receipts.shield.amountLamports) / LAMPORTS_PER_SOL).toFixed(6)} SOL
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Transaction</span>
                  <div className="flex items-center gap-2">
                    {isRealSignature(receipts.shield.depositSignature) ? (
                      <>
                        <a 
                          href={getSolscanTxUrl(receipts.shield.depositSignature)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-ink font-mono hover:underline flex items-center gap-1"
                        >
                          {safeSlice(receipts.shield.depositSignature, 0, 8)}...
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <CopyButton text={receipts.shield.depositSignature} id="shield-sig" />
                      </>
                    ) : (
                      <span className="text-ink font-mono">Confirmed ✓</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Unshield Receipt */}
          {receipts.unshield && (
            <div className="px-6 py-4">
              <h4 className="text-sm font-medium text-muted mb-2">Unshield (Withdraw)</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Amount</span>
                  <span className="text-ink font-mono">
                    {(parseInt(receipts.unshield.amountLamports) / LAMPORTS_PER_SOL).toFixed(6)} SOL
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Recipient</span>
                  <span className="text-ink font-mono">
                    {safeSlice(receipts.unshield.to, 0, 8)}...{safeSlice(receipts.unshield.to, -6)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Transaction</span>
                  <div className="flex items-center gap-2">
                    {isRealSignature(receipts.unshield.withdrawSignature) ? (
                      <>
                        <a 
                          href={getSolscanTxUrl(receipts.unshield.withdrawSignature)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-ink font-mono hover:underline flex items-center gap-1"
                        >
                          {safeSlice(receipts.unshield.withdrawSignature, 0, 8)}...
                          <ExternalLink className="w-3 h-3" />
                        </a>
                        <CopyButton text={receipts.unshield.withdrawSignature} id="unshield-sig" />
                      </>
                    ) : (
                      <span className="text-ink font-mono">Confirmed ✓</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Deploy Receipt */}
          {receipts.submit && (
            <div className="px-6 py-4">
              <h4 className="text-sm font-medium text-muted mb-2">Token Deployment</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted">Mint Address</span>
                  <div className="flex items-center gap-2">
                    <a 
                      href={getSolscanTokenUrl(receipts.submit.mintAddress)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink font-mono hover:underline flex items-center gap-1"
                    >
                      {safeSlice(receipts.submit.mintAddress, 0, 8)}...
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <CopyButton text={receipts.submit.mintAddress || ''} id="mint" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Transaction</span>
                  <div className="flex items-center gap-2">
                    <a 
                      href={getSolscanTxUrl(receipts.submit.signature)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-ink font-mono hover:underline flex items-center gap-1"
                    >
                      {safeSlice(receipts.submit.signature, 0, 8)}...
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <CopyButton text={receipts.submit.signature || ''} id="deploy-sig" />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted">Method</span>
                  <span className="text-ink">
                    {receipts.submit.method === 'jito' ? 'Jito Bundle' : 'Direct RPC'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Deployer */}
          {receipts.deployer && (
            <div className="px-6 py-4">
              <h4 className="text-sm font-medium text-muted mb-2">Deployer Wallet</h4>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Address</span>
                <div className="flex items-center gap-2">
                  <span className="text-ink font-mono">
                    {safeSlice(receipts.deployer.publicKey, 0, 8)}...{safeSlice(receipts.deployer.publicKey, -6)}
                  </span>
                  <CopyButton text={receipts.deployer.publicKey || ''} id="deployer" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Deployer Keys Section - for pump.fun login */}
      {receipts.deployer && (
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
              <Key className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="font-medium text-ink">Deployer Wallet Keys</h3>
              <p className="text-sm text-muted">Use these to manage your token on Pump.fun</p>
            </div>
          </div>

          <div className="space-y-3">
            {/* Public Key / Address */}
            <div className="bg-paper/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted flex items-center gap-1">
                  <Wallet className="w-3 h-3" />
                  Public Address
                </span>
                <button
                  onClick={() => handleCopy(receipts.deployer?.publicKey || '', 'deployer-pub')}
                  className="flex items-center gap-1 text-xs px-2 py-1 bg-hairline hover:bg-hairline/80 rounded transition-colors"
                >
                  {copied === 'deployer-pub' ? (
                    <>
                      <Check className="w-3 h-3 text-green-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
              <code className="text-xs text-ink font-mono break-all">
                {receipts.deployer.publicKey}
              </code>
            </div>

            {/* Private Key */}
            <div className="bg-paper/50 rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted flex items-center gap-1">
                  <Key className="w-3 h-3" />
                  Private Key (Base58)
                </span>
                <button
                  onClick={() => {
                    const keypair = machine.exportDeployerKeypair();
                    if (keypair) {
                      const privateKeyBase58 = bs58.encode(Uint8Array.from(keypair.secretKey));
                      handleCopy(privateKeyBase58, 'deployer-pk');
                    }
                  }}
                  className="flex items-center gap-1 text-xs px-2 py-1 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded transition-colors"
                >
                  {copied === 'deployer-pk' ? (
                    <>
                      <Check className="w-3 h-3 text-green-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy Private Key
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-muted/70 italic">
                Click to copy • Use this to import into Phantom or login to Pump.fun
              </p>
            </div>
          </div>

          {/* Quick tip */}
          <div className="mt-4 pt-4 border-t border-purple-500/20">
            <p className="text-xs text-purple-300">
              <strong>💡 Tip:</strong> Copy your private key and go to{' '}
              <a 
                href="https://pump.fun" 
                target="_blank" 
                rel="noopener noreferrer"
                className="underline hover:text-purple-200"
              >
                pump.fun
              </a>
              {' '}→ Click your wallet → Import with private key to manage your token as the creator.
            </p>
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="grid grid-cols-2 gap-4">
        <button
          onClick={handleDownloadCertificate}
          className="py-3 px-4 bg-paper border border-hairline rounded-lg hover:bg-hairline transition-colors flex items-center justify-center gap-2"
        >
          <Download className="w-4 h-4" />
          Export Certificate
        </button>

        {receipts.submit && (
          <a
            href={getPumpfunUrl(receipts.submit.mintAddress)}
            target="_blank"
            rel="noopener noreferrer"
            className="py-3 px-4 bg-ink text-paper font-medium rounded-lg hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
          >
            <Rocket className="w-4 h-4" />
            View on Pump.fun
          </a>
        )}
      </div>

      {/* Start Over */}
      <div className="text-center">
        <button
          onClick={onReset}
          className="text-sm text-muted hover:text-ink transition-colors"
        >
          Start New Token
        </button>
      </div>

      {/* Important Notes */}
      <div className="bg-ink/10 border border-ink/20 rounded-lg p-4">
        <h4 className="text-sm font-medium text-muted mb-2">Important</h4>
        <ul className="text-sm text-muted space-y-1 list-disc list-inside">
          <li>Download your deployer certificate to claim creator rewards</li>
          <li>Import the deployer wallet to your Phantom/Solflare</li>
          <li>Your privacy is protected - deposits are unlinkable to withdrawals</li>
        </ul>
      </div>
    </div>
  );
}
