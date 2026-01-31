import { useState } from 'react';
import { SpecterLogo } from '../components/SpecterLogo';

interface Props {
  onUnlock: () => void;
}

export function UnlockView({ onUnlock }: Props) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleUnlock() {
    if (!password) {
      setError('Please enter your password');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'UNLOCK_VAULT',
        password,
      });

      if (response.error) {
        throw new Error(response.error);
      }

      onUnlock();
    } catch (err) {
      setError('Invalid password');
    } finally {
      setLoading(false);
    }
  }

  function handleKeyPress(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      handleUnlock();
    }
  }

  return (
    <div className="flex h-full min-h-[500px] flex-col p-6 bg-paper text-ink">
      {/* Header */}
      <div className="mb-10 text-center">
        <div className="mx-auto mb-6 flex items-center justify-center">
          <SpecterLogo className="w-12 h-12 opacity-70 animate-ghost-drift" />
        </div>
        <h1 className="text-lg font-medium tracking-wide">Welcome Back</h1>
        <p className="mt-2 text-sm text-muted">
          Enter your password to unlock
        </p>
      </div>

      {/* Form */}
      <div className="flex-1">
        <label className="mb-1.5 block text-xs text-muted uppercase tracking-wider">Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyPress={handleKeyPress}
          className="w-full rounded-lg border border-hairline bg-transparent p-3 text-sm placeholder-muted focus:border-muted focus:outline-none"
          placeholder="Enter password"
          autoFocus
        />

        {error && (
          <div className="mt-4 border border-hairline rounded-lg p-3 text-xs text-muted">
            {error}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="mt-6 space-y-3">
        <button
          onClick={handleUnlock}
          disabled={loading}
          className="w-full rounded-lg bg-ink text-paper p-3 text-sm font-medium transition hover:opacity-90 disabled:opacity-30"
        >
          {loading ? 'Unlocking...' : 'Unlock'}
        </button>

        <button
          onClick={() => {
            if (confirm('This will reset your wallet. Make sure you have your seed phrase backed up!')) {
              chrome.runtime.sendMessage({ type: 'RESET_VAULT' });
              window.location.reload();
            }
          }}
          className="w-full text-xs text-muted hover:text-ink transition-colors"
        >
          Forgot password? Reset wallet
        </button>
      </div>
    </div>
  );
}
