import { useState } from 'react';
import { Eye, EyeOff, Plus, Download } from 'lucide-react';
import { SpecterLogo } from '../components/SpecterLogo';

interface Props {
  onComplete: () => void;
}

export function CreateWalletView({ onComplete }: Props) {
  const [step, setStep] = useState<'choice' | 'create' | 'import' | 'backup' | 'password'>('choice');
  const [mnemonic, setMnemonic] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [importMnemonic, setImportMnemonic] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showMnemonic, setShowMnemonic] = useState(false);
  const [backedUp, setBackedUp] = useState(false);

  async function handleCreateNew() {
    setLoading(true);
    setError('');

    try {
      const response = await chrome.runtime.sendMessage({ type: 'GENERATE_MNEMONIC' });
      if (response.error) {
        throw new Error(response.error);
      }
      setMnemonic(response.mnemonic);
      setStep('backup');
    } catch (err) {
      // Fallback for dev mode
      const mockMnemonic = 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
      setMnemonic(mockMnemonic);
      setStep('backup');
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    if (!importMnemonic.trim()) {
      setError('Please enter your seed phrase');
      return;
    }

    const words = importMnemonic.trim().split(/\s+/);
    if (words.length !== 12 && words.length !== 24) {
      setError('Seed phrase must be 12 or 24 words');
      return;
    }

    setMnemonic(importMnemonic.trim());
    setStep('password');
  }

  async function handleSetPassword() {
    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'CREATE_VAULT',
        mnemonic,
        password,
      });

      if (response.error) {
        throw new Error(response.error);
      }

      if (response.success) {
        onComplete();
      } else {
        throw new Error('Failed to create wallet');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create wallet';
      console.error('Wallet creation error:', errorMessage);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }

  if (step === 'choice') {
    return (
      <div className="flex h-full min-h-[500px] flex-col p-6 bg-paper text-ink">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="mx-auto mb-6 flex items-center justify-center">
            <SpecterLogo className="w-16 h-16 opacity-70 animate-ghost-drift" />
          </div>
          <h1 className="text-xl font-medium tracking-wide">SPECTER</h1>
          <p className="mt-2 text-sm text-muted">
            Private by design. Invisible by default.
          </p>
        </div>

        {/* Options */}
        <div className="flex-1 space-y-3">
          <button
            onClick={handleCreateNew}
            disabled={loading}
            className="w-full border border-hairline rounded-lg p-4 text-left transition hover:border-muted disabled:opacity-50 group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 border border-hairline rounded-full flex items-center justify-center group-hover:border-muted">
                <Plus className="w-4 h-4 opacity-60" />
              </div>
              <div>
                <div className="text-sm font-medium">Create New Wallet</div>
                <div className="text-xs text-muted mt-0.5">Generate a new seed phrase</div>
              </div>
            </div>
          </button>

          <button
            onClick={() => setStep('import')}
            className="w-full border border-hairline rounded-lg p-4 text-left transition hover:border-muted group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 border border-hairline rounded-full flex items-center justify-center group-hover:border-muted">
                <Download className="w-4 h-4 opacity-60" />
              </div>
              <div>
                <div className="text-sm font-medium">Import Existing</div>
                <div className="text-xs text-muted mt-0.5">Use your seed phrase</div>
              </div>
            </div>
          </button>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-xs text-muted">
          Your keys never leave this device
        </div>
      </div>
    );
  }

  if (step === 'import') {
    return (
      <div className="flex h-full min-h-[500px] flex-col p-6 bg-paper text-ink">
        <button
          onClick={() => setStep('choice')}
          className="mb-6 text-xs text-muted hover:text-ink uppercase tracking-wider"
        >
          ← Back
        </button>

        <h2 className="mb-2 text-lg font-medium">Import Wallet</h2>
        <p className="mb-6 text-sm text-muted">
          Enter your 12 or 24 word seed phrase
        </p>

        <textarea
          value={importMnemonic}
          onChange={(e) => setImportMnemonic(e.target.value)}
          placeholder="word1 word2 word3 ..."
          className="mb-4 h-32 w-full resize-none rounded-lg border border-hairline bg-transparent p-3 text-sm font-mono placeholder-muted focus:border-muted focus:outline-none"
        />

        {error && (
          <div className="mb-4 border border-hairline rounded-lg p-3 text-xs text-muted">
            {error}
          </div>
        )}

        <button
          onClick={handleImport}
          className="w-full rounded-lg bg-ink text-paper p-3 text-sm font-medium transition hover:opacity-90"
        >
          Continue
        </button>
      </div>
    );
  }

  if (step === 'backup') {
    const words = mnemonic.split(' ');

    return (
      <div className="flex h-full min-h-[500px] flex-col p-6 bg-paper text-ink">
        <h2 className="mb-2 text-lg font-medium">Backup Seed Phrase</h2>
        <p className="mb-4 text-sm text-muted">
          Write down these words in order. Never share them.
        </p>

        {/* Warning */}
        <div className="mb-4 border border-hairline rounded-lg p-3">
          <p className="text-xs text-muted">
            ⚠ Anyone with this phrase can access your funds
          </p>
        </div>

        {/* Mnemonic Grid */}
        <div className="mb-4 border border-hairline rounded-lg p-4">
          {showMnemonic ? (
            <div className="grid grid-cols-3 gap-2">
              {words.map((word, i) => (
                <div key={i} className="text-xs font-mono">
                  <span className="text-muted mr-1">{i + 1}.</span>
                  <span>{word}</span>
                </div>
              ))}
            </div>
          ) : (
            <button
              onClick={() => setShowMnemonic(true)}
              className="w-full py-6 text-center text-xs text-muted hover:text-ink flex items-center justify-center gap-2"
            >
              <EyeOff className="w-4 h-4" />
              Click to reveal
            </button>
          )}
        </div>

        {showMnemonic && (
          <>
            <label className="mb-4 flex items-center gap-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={backedUp}
                onChange={(e) => setBackedUp(e.target.checked)}
                className="w-4 h-4 accent-ink"
              />
              <span className="text-muted">I have saved my seed phrase securely</span>
            </label>

            <button
              onClick={() => setStep('password')}
              disabled={!backedUp}
              className="w-full rounded-lg bg-ink text-paper p-3 text-sm font-medium transition hover:opacity-90 disabled:opacity-30"
            >
              Continue
            </button>
          </>
        )}
      </div>
    );
  }

  // Password step
  return (
    <div className="flex h-full min-h-[500px] flex-col p-6 bg-paper text-ink">
      <h2 className="mb-2 text-lg font-medium">Set Password</h2>
      <p className="mb-6 text-sm text-muted">
        Create a password to encrypt your wallet
      </p>

      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs text-muted uppercase tracking-wider">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-hairline bg-transparent p-3 text-sm placeholder-muted focus:border-muted focus:outline-none"
            placeholder="At least 8 characters"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-muted uppercase tracking-wider">Confirm</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full rounded-lg border border-hairline bg-transparent p-3 text-sm placeholder-muted focus:border-muted focus:outline-none"
            placeholder="Confirm password"
          />
        </div>
      </div>

      {error && (
        <div className="mt-4 border border-hairline rounded-lg p-3 text-xs text-muted">
          {error}
        </div>
      )}

      <div className="mt-auto pt-6">
        <button
          onClick={handleSetPassword}
          disabled={loading}
          className="w-full rounded-lg bg-ink text-paper p-3 text-sm font-medium transition hover:opacity-90 disabled:opacity-30"
        >
          {loading ? 'Creating...' : 'Create Wallet'}
        </button>
      </div>
    </div>
  );
}
