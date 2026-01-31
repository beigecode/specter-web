'use client';

import { useState } from 'react';
import { Key, Copy, Check, Download, Eye, EyeOff } from 'lucide-react';
import type { WizardMachine, WizardState, DeployerWalletExport } from '@/src/core/mocat';

interface StepDeployerProps {
  machine: WizardMachine;
  state: WizardState;
  onComplete: () => void;
}

export function StepDeployer({ machine, state, onComplete }: StepDeployerProps) {
  const [showPrivateKey, setShowPrivateKey] = useState(false);
  const [copied, setCopied] = useState<'pubkey' | 'privkey' | null>(null);
  
  const deployerReceipt = state.receipts.deployer;
  const exportData = machine.exportDeployer();

  const handleCopy = async (text: string, type: 'pubkey' | 'privkey') => {
    await navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDownload = () => {
    machine.downloadDeployerCertificate();
  };

  const handleContinue = () => {
    if (deployerReceipt) {
      onComplete();
    }
  };

  if (!deployerReceipt || !exportData) {
    return (
      <div className="space-y-6">
        <div className="bg-hairline/30 border border-hairline rounded-xl p-6 text-center">
          <p className="text-muted">
            Deployer wallet will be created during the shield step.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Deployer Info */}
      <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-full bg-ink/20 flex items-center justify-center">
            <Key className="w-6 h-6 text-ink" />
          </div>
          <div>
            <h3 className="text-lg font-medium text-ink">Deployer Wallet Created</h3>
            <p className="text-sm text-muted">This wallet will deploy your token on Pump.fun</p>
          </div>
        </div>

        <div className="space-y-4">
          {/* Public Key */}
          <div>
            <label className="block text-sm font-medium text-muted mb-2">
              Public Key (Address)
            </label>
            <div className="flex items-center gap-2">
              <code className="flex-1 bg-paper border border-hairline rounded-lg px-4 py-3 text-sm text-ink font-mono break-all">
                {exportData.publicKey}
              </code>
              <button
                onClick={() => handleCopy(exportData.publicKey, 'pubkey')}
                className="p-3 bg-paper border border-hairline rounded-lg hover:bg-hairline transition-colors"
              >
                {copied === 'pubkey' ? (
                  <Check className="w-4 h-4 text-ink" />
                ) : (
                  <Copy className="w-4 h-4 text-muted" />
                )}
              </button>
            </div>
          </div>

          {/* Private Key */}
          <div>
            <label className="block text-sm font-medium text-muted mb-2">
              Private Key (Base58) - Keep Secret!
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 relative">
                <code className="block bg-paper border border-hairline rounded-lg px-4 py-3 text-sm text-ink font-mono break-all">
                  {showPrivateKey ? exportData.privateKeyBase58 : '••••••••••••••••••••••••••••••••••••••••'}
                </code>
              </div>
              <button
                onClick={() => setShowPrivateKey(!showPrivateKey)}
                className="p-3 bg-paper border border-hairline rounded-lg hover:bg-hairline transition-colors"
              >
                {showPrivateKey ? (
                  <EyeOff className="w-4 h-4 text-muted" />
                ) : (
                  <Eye className="w-4 h-4 text-muted" />
                )}
              </button>
              {showPrivateKey && (
                <button
                  onClick={() => handleCopy(exportData.privateKeyBase58, 'privkey')}
                  className="p-3 bg-paper border border-hairline rounded-lg hover:bg-hairline transition-colors"
                >
                  {copied === 'privkey' ? (
                    <Check className="w-4 h-4 text-ink" />
                  ) : (
                    <Copy className="w-4 h-4 text-muted" />
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Download Certificate */}
      <button
        onClick={handleDownload}
        className="w-full py-3 px-4 bg-paper border border-hairline rounded-lg hover:bg-hairline transition-colors flex items-center justify-center gap-2"
      >
        <Download className="w-4 h-4" />
        Download Deployer Certificate
      </button>

      {/* Warning */}
      <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
        <p className="text-sm text-red-400">
          <strong>Critical:</strong> Download and securely store your deployer certificate. 
          If you lose it, you will lose access to your token&apos;s creator rewards on Pump.fun.
        </p>
      </div>

      {/* Continue */}
      <button
        onClick={handleContinue}
        className="w-full py-3 px-4 bg-ink text-paper font-medium rounded-lg hover:opacity-90 transition-opacity"
      >
        Continue to Unshield
      </button>

      {/* Instructions */}
      <div className="bg-hairline/30 border border-hairline rounded-lg p-4">
        <h4 className="text-sm font-medium text-ink mb-2">Import to Phantom/Solflare</h4>
        <ol className="text-sm text-muted space-y-1 list-decimal list-inside">
          <li>Open your wallet extension</li>
          <li>Go to Settings → Add/Import Wallet</li>
          <li>Select &quot;Import Private Key&quot;</li>
          <li>Paste the Base58 private key above</li>
        </ol>
      </div>
    </div>
  );
}
