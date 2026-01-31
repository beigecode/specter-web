import { useState, useEffect } from 'react';
import { WalletView } from './views/WalletView';
import { CreateWalletView } from './views/CreateWalletView';
import { UnlockView } from './views/UnlockView';
import { CreateClaimView } from './views/CreateClaimView';
import { CardView } from './views/CardView';

type View = 'loading' | 'create' | 'unlock' | 'wallet' | 'claim' | 'card';

// Helper to send message with timeout
function sendMessageWithTimeout(
  message: { type: string; [key: string]: unknown },
  timeoutMs: number = 5000
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Message timeout - background script may have crashed'));
    }, timeoutMs);

    chrome.runtime.sendMessage(message, (response) => {
      clearTimeout(timer);
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(response);
      }
    });
  });
}

export default function App() {
  const [view, setView] = useState<View>('loading');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkVaultStatus();
  }, []);

  async function checkVaultStatus() {
    try {
      const response = await sendMessageWithTimeout({ type: 'GET_VAULT_STATUS' }) as {
        hasVault: boolean;
        isUnlocked: boolean;
      };
      
      if (response.hasVault) {
        if (response.isUnlocked) {
          setIsUnlocked(true);
          setView('wallet');
        } else {
          setView('unlock');
        }
      } else {
        setView('create');
      }
    } catch (err) {
      console.error('Failed to check vault status:', err);
      setError((err as Error).message);
      setView('create');
    }
  }

  async function handleWalletCreated() {
    setIsUnlocked(true);
    setView('wallet');
  }

  async function handleUnlocked() {
    setIsUnlocked(true);
    setView('wallet');
  }

  async function handleLock() {
    try {
      await chrome.runtime.sendMessage({ type: 'LOCK_VAULT' });
    } catch {
      // Dev mode
    }
    setIsUnlocked(false);
    setView('unlock');
  }

  function handleCreateClaimClick() {
    setView('claim');
  }

  function handleCardClick() {
    setView('card');
  }

  function handleBackToWallet() {
    setView('wallet');
  }

  if (view === 'loading') {
    return (
      <div className="flex h-full min-h-[500px] flex-col items-center justify-center p-4 bg-paper text-ink">
        <div className="animate-ghost-drift text-4xl mb-4 opacity-50">👻</div>
        <div className="text-xs text-muted uppercase tracking-wider">Loading...</div>
        {error && (
          <div className="mt-4 border border-hairline rounded-lg p-3 text-xs text-muted">
            {error}
          </div>
        )}
      </div>
    );
  }

  if (view === 'create') {
    return <CreateWalletView onComplete={handleWalletCreated} />;
  }

  if (view === 'unlock') {
    return <UnlockView onUnlock={handleUnlocked} />;
  }

  if (view === 'claim') {
    return <CreateClaimView onBack={handleBackToWallet} />;
  }

  if (view === 'card') {
    return <CardView onBack={handleBackToWallet} />;
  }

  return (
    <WalletView 
      onLock={handleLock} 
      onCreateClaimClick={handleCreateClaimClick} 
      onCardClick={handleCardClick}
      onNeedsUnlock={() => setView('unlock')} 
    />
  );
}
