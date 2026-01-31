import { useState, useEffect, useCallback } from 'react';
import { Copy, ExternalLink, RefreshCw, Gift, Lock, CreditCard } from 'lucide-react';
import { SpecterLogo } from '../components/SpecterLogo';

interface Props {
  onLock: () => void;
  onCreateClaimClick: () => void;
  onNeedsUnlock: () => void;
  onCardClick?: () => void;
}

interface AccountInfo {
  publicKey: string;
  name: string;
}

interface BalanceInfo {
  solBalance: number;
  tokens: Array<{
    mint: string;
    symbol: string;
    name: string;
    uiAmount: number;
  }>;
}

interface Transaction {
  signature: string;
  blockTime: number | null;
  type: 'send' | 'receive' | 'unknown';
  status: 'success' | 'failed';
  amount?: number;
  otherParty?: string;
}

type Network = 'mainnet' | 'devnet';

export function WalletView({ onLock, onCreateClaimClick, onNeedsUnlock, onCardClick }: Props) {
  const [account, setAccount] = useState<AccountInfo | null>(null);
  const [balance, setBalance] = useState<BalanceInfo>({ solBalance: 0, tokens: [] });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [network, setNetwork] = useState<Network>('mainnet');
  const [explorerCluster, setExplorerCluster] = useState('');

  const fetchBalances = useCallback(async () => {
    if (!account?.publicKey) return;
    setRefreshing(true);
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_BALANCES' });
      if (response && typeof response.solBalance === 'number') {
        setBalance({
          solBalance: response.solBalance,
          tokens: response.tokens || [],
        });
      }
    } catch (err) {
      console.error('Failed to fetch balances:', err);
    }
    setRefreshing(false);
  }, [account]);

  const fetchTransactions = useCallback(async () => {
    if (!account?.publicKey) return;
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_TRANSACTIONS', limit: 10 });
      if (response?.transactions) {
        setTransactions(response.transactions);
      }
    } catch (err) {
      console.error('Failed to fetch transactions:', err);
    }
  }, [account]);

  useEffect(() => {
    fetchAccountInfo();
    fetchNetwork();
  }, []);

  async function fetchNetwork() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_NETWORK' });
      if (response?.network) {
        setNetwork(response.network);
        setExplorerCluster(response.network === 'devnet' ? '?cluster=devnet' : '');
      }
    } catch (err) {
      console.error('Failed to fetch network:', err);
    }
  }

  async function handleNetworkSwitch(newNetwork: Network) {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'SET_NETWORK', network: newNetwork });
      if (response?.success) {
        setNetwork(newNetwork);
        setExplorerCluster(newNetwork === 'devnet' ? '?cluster=devnet' : '');
        fetchBalances();
        fetchTransactions();
      }
    } catch (err) {
      console.error('Failed to switch network:', err);
    }
  }

  useEffect(() => {
    if (account?.publicKey) {
      fetchBalances();
      fetchTransactions();
    }
  }, [account, fetchBalances, fetchTransactions]);

  async function fetchAccountInfo() {
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_ACCOUNT_INFO' });
      
      if (response?.error) {
        if (response.error === 'Wallet is locked') {
          onNeedsUnlock();
          return;
        }
        setError(response.error);
      } else if (response?.account?.publicKey) {
        setAccount(response.account);
        setError(null);
      } else {
        setError('No account found');
      }
    } catch (err) {
      console.error('Failed to fetch account:', err);
      setError((err as Error).message);
    }
    setLoading(false);
  }

  async function copyAddress() {
    if (!account) return;
    await navigator.clipboard.writeText(account.publicKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-[500px] items-center justify-center bg-paper">
        <SpecterLogo className="w-12 h-12 opacity-50 animate-ghost-flicker" />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[500px] flex-col bg-paper text-ink">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
        <div className="flex items-center gap-2">
          <SpecterLogo className="w-5 h-5 opacity-80" />
          <span className="text-sm font-medium tracking-wide">SPECTER</span>
        </div>
        <div className="flex items-center gap-3">
          {/* Network Toggle */}
          <div className="flex items-center border border-hairline rounded">
            <button
              onClick={() => handleNetworkSwitch('mainnet')}
              className={`px-2 py-1 text-xs transition-colors ${
                network === 'mainnet'
                  ? 'bg-ink text-paper'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Main
            </button>
            <button
              onClick={() => handleNetworkSwitch('devnet')}
              className={`px-2 py-1 text-xs transition-colors ${
                network === 'devnet'
                  ? 'bg-ink text-paper'
                  : 'text-muted hover:text-ink'
              }`}
            >
              Dev
            </button>
          </div>
          <button
            onClick={onLock}
            className="p-1.5 text-muted hover:text-ink transition-colors"
            title="Lock wallet"
          >
            <Lock className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Account */}
      <div className="border-b border-hairline px-4 py-3">
        {error ? (
          <div className="text-sm text-muted">
            {error}
          </div>
        ) : account?.publicKey ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-muted uppercase tracking-wider">{account.name || 'Account 1'}</div>
              <button
                onClick={copyAddress}
                className="mt-1 flex items-center gap-2 text-sm font-mono text-ink/80 hover:text-ink"
              >
                {account.publicKey.slice(0, 6)}...{account.publicKey.slice(-4)}
                {copied ? (
                  <span className="text-xs">✓</span>
                ) : (
                  <Copy className="w-3 h-3 opacity-50" />
                )}
              </button>
            </div>
          </div>
        ) : (
          <div className="text-sm text-muted">No account loaded</div>
        )}
      </div>

      {/* Balance */}
      <div className="flex-1 p-6">
        <div className="text-center">
          <div className="flex items-center justify-center gap-3">
            <span className="text-4xl font-medium font-mono tracking-tight">
              {balance.solBalance.toFixed(4)}
            </span>
            <span className="text-lg text-muted">SOL</span>
            <button
              onClick={fetchBalances}
              disabled={refreshing}
              className="p-2 text-muted hover:text-ink disabled:opacity-30 transition-colors"
              title="Refresh balance"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
          {network === 'devnet' && balance.solBalance === 0 && account?.publicKey && (
            <a
              href={`https://faucet.solana.com/?address=${account.publicKey}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-block text-xs text-muted hover:text-ink underline underline-offset-2"
            >
              Get devnet SOL →
            </a>
          )}
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-3 gap-2">
          <button
            onClick={copyAddress}
            className="flex flex-col items-center gap-2 border border-hairline rounded-lg p-3 transition hover:border-muted hover:bg-ink/5"
          >
            <Copy className="w-5 h-5 opacity-60" />
            <span className="text-xs font-medium uppercase tracking-wider">Receive</span>
          </button>
          <button
            onClick={onCreateClaimClick}
            className="flex flex-col items-center gap-2 border border-hairline rounded-lg p-3 transition hover:border-muted hover:bg-ink/5"
          >
            <Gift className="w-5 h-5 opacity-60" />
            <span className="text-xs font-medium uppercase tracking-wider">Claim</span>
          </button>
          <button
            onClick={onCardClick}
            className="flex flex-col items-center gap-2 border border-hairline rounded-lg p-3 transition hover:border-muted hover:bg-ink/5"
          >
            <CreditCard className="w-5 h-5 opacity-60" />
            <span className="text-xs font-medium uppercase tracking-wider">Card</span>
          </button>
        </div>

        {/* Create Claim CTA */}
        <button
          onClick={onCreateClaimClick}
          className="mt-6 w-full border border-hairline rounded-lg p-4 text-left transition hover:border-muted group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border border-hairline rounded-full flex items-center justify-center group-hover:border-muted">
              <Gift className="w-4 h-4 opacity-60" />
            </div>
            <div>
              <div className="text-sm font-medium">Invite to Specter</div>
              <div className="text-xs text-muted mt-0.5">Create a claim link</div>
            </div>
          </div>
        </button>
      </div>

      {/* Activity */}
      <div className="border-t border-hairline p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-medium uppercase tracking-wider text-muted">Activity</div>
          <button
            onClick={() => { fetchBalances(); fetchTransactions(); }}
            className="text-xs text-muted hover:text-ink"
          >
            Refresh
          </button>
        </div>
        <div className="max-h-28 overflow-y-auto no-scrollbar">
          {transactions.length === 0 ? (
            <div className="text-center text-xs text-muted py-4">
              No transactions yet
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.slice(0, 3).map((tx) => (
                <a
                  key={tx.signature}
                  href={`https://explorer.solana.com/tx/${tx.signature}${explorerCluster}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between border border-hairline rounded p-2.5 text-xs hover:border-muted transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <span className={`font-mono ${tx.type === 'send' ? 'text-muted' : 'text-ink'}`}>
                      {tx.type === 'send' ? '↑' : tx.type === 'receive' ? '↓' : '•'}
                    </span>
                    <span className="capitalize text-ink/80">
                      {tx.type === 'unknown' ? 'Tx' : tx.type}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    {tx.amount !== undefined && (
                      <span className={tx.type === 'send' ? 'text-muted' : 'text-ink'}>
                        {tx.type === 'send' ? '-' : '+'}{tx.amount.toFixed(4)}
                      </span>
                    )}
                    <ExternalLink className="w-3 h-3 opacity-30" />
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
