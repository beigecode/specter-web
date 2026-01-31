'use client';

import { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { Keypair, Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { AlertTriangle, Search, ArrowLeft, Download, RefreshCw, Send, CheckCircle, XCircle, Info, Copy, Key, ShieldAlert, Eye } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import bs58 from 'bs58';
import { GhostWriting } from '@/src/components/GhostWriting';

// Specter Logo component
function SpecterLogo({ size = 24 }: { size?: number }) {
  return (
    <Image
      src="/specter-white.png"
      alt="Specter"
      width={size}
      height={size}
      className="object-contain"
    />
  );
}

interface StorageData {
  key: string;
  type: 'notes' | 'receipt' | 'shield' | 'deployer' | 'unknown';
  data: unknown;
}

interface WalletInfo {
  address: string;
  balance: number;
  secretKey: number[];
  type: 'shield' | 'deployer';
  createdAt: number;
}

interface RecoveryResult {
  shieldWalletAddress: string;
  shieldWalletBalance: number;
  privateBalance: number;
  canRecover: boolean;
}

export default function RecoverPage() {
  const { publicKey, connected } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Manual recovery
  const [secretKeyInput, setSecretKeyInput] = useState('');
  const [recoveredKeypair, setRecoveredKeypair] = useState<Keypair | null>(null);
  const [recoveryResult, setRecoveryResult] = useState<RecoveryResult | null>(null);
  
  // Storage scan
  const [storageData, setStorageData] = useState<StorageData[]>([]);
  const [foundWallets, setFoundWallets] = useState<WalletInfo[]>([]);
  const [scanned, setScanned] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Copy to clipboard helper
  const copyToClipboard = async (text: string, keyId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(keyId);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Scan localStorage for any relevant data
  const scanStorage = async () => {
    if (typeof window === 'undefined') return;
    
    const data: StorageData[] = [];
    const wallets: WalletInfo[] = [];
    
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      
      // Look for wizard-related keys including specter shield and deployer wallets
      if (key.startsWith('mocat_') || key.startsWith('specter_shield_') || key.startsWith('specter_deployer_') || key.includes('wizard') || key.includes('shield') || key.includes('note')) {
        try {
          const value = localStorage.getItem(key);
          if (value) {
            const parsed = JSON.parse(value);
            let type: 'notes' | 'receipt' | 'shield' | 'deployer' | 'unknown' = 'unknown';
            if (key.includes('notes')) type = 'notes';
            if (key.includes('receipt')) type = 'receipt';
            if (key.startsWith('specter_shield_')) type = 'shield';
            if (key.startsWith('specter_deployer_')) type = 'deployer';
            
            // Check if this is a shield wallet backup
            if (key.startsWith('specter_shield_') && parsed.secretKey) {
              wallets.push({
                address: parsed.publicKey,
                balance: 0, // Will be fetched
                secretKey: parsed.secretKey,
                type: 'shield',
                createdAt: parsed.createdAt || 0,
              });
            }
            
            // Check if this is a deployer wallet backup
            if (key.startsWith('specter_deployer_') && parsed.secretKey) {
              wallets.push({
                address: parsed.publicKey,
                balance: 0, // Will be fetched
                secretKey: parsed.secretKey,
                type: 'deployer',
                createdAt: parsed.createdAt || 0,
              });
            }
            
            data.push({ key, type, data: parsed });
          }
        } catch {
          // Not JSON, skip
        }
      }
    }
    
    setStorageData(data);
    setScanned(true);
    
    // Fetch balances for found wallets
    if (wallets.length > 0) {
      const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
      const connection = new Connection(rpcUrl, 'confirmed');
      
      const walletsWithBalances = await Promise.all(
        wallets.map(async (wallet) => {
          try {
            const pubkey = new PublicKey(wallet.address);
            const balance = await connection.getBalance(pubkey);
            return { ...wallet, balance: balance / LAMPORTS_PER_SOL };
          } catch {
            return wallet;
          }
        })
      );
      
      // Sort by balance (highest first), then by creation time (newest first)
      walletsWithBalances.sort((a, b) => {
        if (b.balance !== a.balance) return b.balance - a.balance;
        return b.createdAt - a.createdAt;
      });
      
      setFoundWallets(walletsWithBalances);
    }
  };

  useEffect(() => {
    scanStorage();
  }, []);

  // Parse secret key input
  const parseSecretKey = () => {
    setError(null);
    setRecoveryResult(null);
    
    try {
      let keypair: Keypair;
      const trimmed = secretKeyInput.trim();
      
      // Try parsing as JSON array
      if (trimmed.startsWith('[')) {
        const arr = JSON.parse(trimmed);
        keypair = Keypair.fromSecretKey(Uint8Array.from(arr));
      }
      // Try parsing as base58
      else if (trimmed.length > 0) {
        const decoded = bs58.decode(trimmed);
        keypair = Keypair.fromSecretKey(decoded);
      } else {
        throw new Error('Please enter a secret key');
      }
      
      setRecoveredKeypair(keypair);
      checkBalances(keypair);
    } catch (err) {
      setError(`Invalid secret key format: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setRecoveredKeypair(null);
    }
  };

  // Check balances for a keypair
  const checkBalances = async (keypair: Keypair) => {
    setLoading(true);
    setError(null);
    
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
      const connection = new Connection(rpcUrl, 'confirmed');
      
      // Check on-chain balance of the shield wallet
      const shieldWalletBalance = await connection.getBalance(keypair.publicKey);
      
      // Check private balance in Privacy Cash pool
      let privateBalance = 0;
      try {
        const response = await fetch('/api/privacycash/balance', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ownerSecretKey: Array.from(keypair.secretKey),
            cluster: 'mainnet-beta',
          }),
        });
        
        if (response.ok) {
          const data = await response.json();
          privateBalance = data.balance || 0;
        }
      } catch {
        console.warn('Could not check private balance');
      }
      
      setRecoveryResult({
        shieldWalletAddress: keypair.publicKey.toBase58(),
        shieldWalletBalance: shieldWalletBalance / LAMPORTS_PER_SOL,
        privateBalance: privateBalance / LAMPORTS_PER_SOL,
        canRecover: shieldWalletBalance > 0 || privateBalance > 0,
      });
    } catch (err) {
      setError(`Failed to check balances: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Withdraw from Privacy Cash pool to connected wallet
  const withdrawFromPool = async () => {
    if (!recoveredKeypair || !publicKey || !recoveryResult) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      const lamports = Math.floor(recoveryResult.privateBalance * LAMPORTS_PER_SOL * 0.99); // 1% for fees
      
      const response = await fetch('/api/privacycash/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ownerSecretKey: Array.from(recoveredKeypair.secretKey),
          lamports,
          recipientAddress: publicKey.toBase58(),
          cluster: 'mainnet-beta',
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || data.message || 'Withdrawal failed');
      }
      
      setSuccess(`Withdrawal successful! Signature: ${data.signature}`);
      
      // Refresh balances
      await checkBalances(recoveredKeypair);
    } catch (err) {
      setError(`Withdrawal failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  // Transfer from shield wallet to connected wallet
  const transferFromShieldWallet = async () => {
    if (!recoveredKeypair || !publicKey || !recoveryResult) return;
    
    setLoading(true);
    setError(null);
    setSuccess(null);
    
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
      const connection = new Connection(rpcUrl, 'confirmed');
      
      // Leave some for rent
      const balance = recoveryResult.shieldWalletBalance * LAMPORTS_PER_SOL;
      const transferAmount = balance - 5000; // Leave 5000 lamports for fee
      
      if (transferAmount <= 0) {
        throw new Error('Insufficient balance to transfer');
      }
      
      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: recoveredKeypair.publicKey,
          toPubkey: publicKey,
          lamports: transferAmount,
        })
      );
      
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.lastValidBlockHeight = lastValidBlockHeight;
      tx.feePayer = recoveredKeypair.publicKey;
      
      tx.sign(recoveredKeypair);
      
      const sig = await connection.sendRawTransaction(tx.serialize());
      await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight });
      
      setSuccess(`Transfer successful! Signature: ${sig}`);
      
      // Refresh balances
      await checkBalances(recoveredKeypair);
    } catch (err) {
      setError(`Transfer failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <GhostWriting variant="subtle" />
      <div className="min-h-screen bg-paper relative z-10">
        {/* Header - consistent with main theme */}
        <nav className="fixed top-0 left-0 right-0 z-50 border-b border-hairline bg-paper/80 backdrop-blur-sm">
          <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2 group">
              <SpecterLogo size={28} />
              <span className="font-display text-lg tracking-wide">Specter</span>
            </Link>
            <div className="flex items-center gap-4">
              <Link 
                href="/wizard" 
                className="flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back to Wizard</span>
              </Link>
              <WalletMultiButton />
            </div>
          </div>
        </nav>

        <div className="max-w-4xl mx-auto px-6 py-12 pt-24">
          <h1 className="text-3xl font-display font-bold text-ink mb-2">Fund Recovery</h1>
          <p className="text-muted mb-8">
            Recover SOL from shield wallets, deployer wallets, or the Privacy Cash pool.
          </p>

          {/* PRIVACY WARNING - Critical */}
          <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-6 mb-6">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 text-red-400 flex-shrink-0" />
              <div>
                <h3 className="font-medium text-red-400 mb-2 flex items-center gap-2">
                  <Eye className="w-4 h-4" />
                  Privacy Warning
                </h3>
                <p className="text-sm text-red-300 mb-3">
                  <strong>Recovering funds to your original wallet will break the privacy chain.</strong>
                </p>
                <ul className="text-sm text-red-300/80 space-y-1">
                  <li>• Your shield/deployer wallet will be <strong>publicly linked</strong> to your main wallet on-chain</li>
                  <li>• Any tokens created with this deployer will be <strong>traceable back to you</strong></li>
                  <li>• Only use recovery as a <strong>last resort</strong> when the wizard fails</li>
                  <li>• For maximum privacy, consider withdrawing to a <strong>fresh wallet address</strong> instead</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Information */}
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-6 mb-8">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-400 flex-shrink-0" />
              <div>
                <h3 className="font-medium text-amber-400 mb-2">How Recovery Works</h3>
                <ul className="text-sm text-amber-300 space-y-1">
                  <li>• Specter automatically saves your <strong>shield</strong> and <strong>deployer</strong> wallet keys to localStorage</li>
                  <li>• If your wizard session failed, funds may be stuck in one of these wallets</li>
                  <li>• The page will automatically scan and show any wallets with recoverable balances</li>
                  <li>• Connect your wallet and click "Recover" to transfer funds</li>
                </ul>
              </div>
            </div>
          </div>

        {/* Found Wallets with Balances */}
        {foundWallets.length > 0 && (
          <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-6 mb-8">
            <h2 className="text-lg font-medium text-green-400 mb-4 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" />
              Found {foundWallets.length} Wallet{foundWallets.length > 1 ? 's' : ''} with Recoverable Funds
            </h2>
            
            <div className="space-y-3">
              {foundWallets.filter(w => w.balance > 0).map((wallet, i) => (
                <div key={i} className="bg-paper/50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <span className={`text-xs px-2 py-0.5 rounded mr-2 ${
                        wallet.type === 'deployer' ? 'bg-purple-500/20 text-purple-400' : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {wallet.type === 'deployer' ? 'Deployer Wallet' : 'Shield Wallet'}
                      </span>
                      <code className="text-xs text-muted font-mono">
                        {wallet.address.slice(0, 8)}...{wallet.address.slice(-8)}
                      </code>
                    </div>
                    <span className="text-green-400 font-mono font-medium">
                      {wallet.balance.toFixed(6)} SOL
                    </span>
                  </div>
                  
                  {/* Copy Keys Section - especially useful for deployers to login to pump.fun */}
                  <div className="flex flex-wrap gap-2 mb-3">
                    <button
                      onClick={() => copyToClipboard(wallet.address, `pub-${i}`)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-hairline/50 hover:bg-hairline rounded-lg transition-colors"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedKey === `pub-${i}` ? 'Copied!' : 'Copy Address'}
                    </button>
                    <button
                      onClick={() => {
                        const secretKeyBase58 = bs58.encode(Uint8Array.from(wallet.secretKey));
                        copyToClipboard(secretKeyBase58, `pk-${i}`);
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-lg transition-colors"
                    >
                      <Key className="w-3 h-3" />
                      {copiedKey === `pk-${i}` ? 'Copied!' : 'Copy Private Key'}
                    </button>
                    {wallet.type === 'deployer' && (
                      <a
                        href="https://pump.fun"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 rounded-lg transition-colors"
                      >
                        🎃 Open Pump.fun
                      </a>
                    )}
                  </div>
                  
                  {connected ? (
                    <button
                      onClick={async () => {
                        setLoading(true);
                        setError(null);
                        setSuccess(null);
                        try {
                          const keypair = Keypair.fromSecretKey(Uint8Array.from(wallet.secretKey));
                          const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
                          const connection = new Connection(rpcUrl, 'confirmed');
                          
                          const balance = await connection.getBalance(keypair.publicKey);
                          const transferAmount = balance - 5000; // Leave 5000 lamports for fee
                          
                          if (transferAmount <= 0) {
                            throw new Error('Insufficient balance to transfer');
                          }
                          
                          const tx = new Transaction().add(
                            SystemProgram.transfer({
                              fromPubkey: keypair.publicKey,
                              toPubkey: publicKey!,
                              lamports: transferAmount,
                            })
                          );
                          
                          const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
                          tx.recentBlockhash = blockhash;
                          tx.lastValidBlockHeight = lastValidBlockHeight;
                          tx.feePayer = keypair.publicKey;
                          
                          tx.sign(keypair);
                          
                          const sig = await connection.sendRawTransaction(tx.serialize());
                          await connection.confirmTransaction({ signature: sig, blockhash, lastValidBlockHeight });
                          
                          setSuccess(`Recovered ${(transferAmount / LAMPORTS_PER_SOL).toFixed(6)} SOL! TX: ${sig}`);
                          
                          // Rescan to update balances
                          await scanStorage();
                        } catch (err) {
                          setError(`Recovery failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
                        } finally {
                          setLoading(false);
                        }
                      }}
                      disabled={loading}
                      className="w-full py-2 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Recover {wallet.balance.toFixed(4)} SOL to Connected Wallet
                    </button>
                  ) : (
                    <p className="text-sm text-muted">Connect your wallet above to recover these funds.</p>
                  )}
                </div>
              ))}
              
              {foundWallets.filter(w => w.balance === 0).length > 0 && (
                <div className="text-sm text-muted mt-2">
                  + {foundWallets.filter(w => w.balance === 0).length} wallet(s) with zero balance
                </div>
              )}
              
              {/* Info about using deployer keys */}
              {foundWallets.some(w => w.type === 'deployer') && (
                <div className="mt-4 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                  <p className="text-xs text-purple-300 flex items-start gap-2">
                    <Key className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      <strong>Tip:</strong> Use the "Copy Private Key" button to get your deployer wallet's private key in base58 format. 
                      You can import this into Phantom or use it to login to pump.fun to manage tokens created with this wallet.
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Stored Data Scan */}
        <div className="bg-hairline/30 border border-hairline rounded-xl p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-medium text-ink flex items-center gap-2">
              <Search className="w-5 h-5" />
              Stored Session Data
            </h2>
            <button
              onClick={scanStorage}
              disabled={loading}
              className="text-sm text-orange-400 hover:text-orange-300 flex items-center gap-1 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Rescan
            </button>
          </div>
          
          {scanned && storageData.length === 0 && (
            <p className="text-muted text-sm">No wizard session data found in localStorage.</p>
          )}
          
          {storageData.length > 0 && (
            <div className="space-y-3">
              {storageData.map((item, i) => (
                <div key={i} className="bg-paper/50 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <code className="text-xs text-orange-400">{item.key}</code>
                    <span className={`text-xs px-2 py-0.5 rounded ${
                      item.type === 'notes' ? 'bg-green-500/20 text-green-400' :
                      item.type === 'receipt' ? 'bg-blue-500/20 text-blue-400' :
                      item.type === 'shield' ? 'bg-blue-500/20 text-blue-400' :
                      item.type === 'deployer' ? 'bg-purple-500/20 text-purple-400' :
                      'bg-gray-500/20 text-gray-400'
                    }`}>
                      {item.type}
                    </span>
                  </div>
                  <pre className="text-xs text-muted overflow-x-auto max-h-32">
                    {JSON.stringify(item.data, null, 2)}
                  </pre>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Manual Recovery */}
        <div className="bg-hairline/30 border border-hairline rounded-xl p-6 mb-8">
          <h2 className="text-lg font-medium text-ink mb-4 flex items-center gap-2">
            <Download className="w-5 h-5" />
            Manual Recovery
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-2">
                Shield Wallet Secret Key
              </label>
              <textarea
                value={secretKeyInput}
                onChange={(e) => setSecretKeyInput(e.target.value)}
                placeholder="Paste your secret key here (JSON array or base58)..."
                className="w-full bg-paper border border-hairline rounded-lg px-4 py-3 text-ink text-sm font-mono focus:outline-none focus:ring-2 focus:ring-orange-500/50 h-24"
              />
              <p className="text-xs text-muted mt-1">
                Format: JSON array like [1,2,3,...] or base58 encoded string
              </p>
            </div>
            
            <button
              onClick={parseSecretKey}
              disabled={loading || !secretKeyInput.trim()}
              className="px-6 py-2 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              Check Balances
            </button>
          </div>
        </div>

        {/* Recovery Result */}
        {recoveryResult && (
          <div className="bg-hairline/30 border border-hairline rounded-xl p-6 mb-8">
            <h2 className="text-lg font-medium text-ink mb-4">Recovery Status</h2>
            
            <div className="space-y-4">
              {/* Shield Wallet Info */}
              <div className="bg-paper/50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted">Shield Wallet Address</span>
                  <code className="text-xs text-orange-400 font-mono">
                    {recoveryResult.shieldWalletAddress.slice(0, 8)}...{recoveryResult.shieldWalletAddress.slice(-8)}
                  </code>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted">On-chain Balance</span>
                  <span className={`font-mono ${recoveryResult.shieldWalletBalance > 0 ? 'text-green-400' : 'text-muted'}`}>
                    {recoveryResult.shieldWalletBalance.toFixed(6)} SOL
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted">Privacy Cash Pool Balance</span>
                  <span className={`font-mono ${recoveryResult.privateBalance > 0 ? 'text-green-400' : 'text-muted'}`}>
                    {recoveryResult.privateBalance.toFixed(6)} SOL
                  </span>
                </div>
              </div>

              {/* Recovery Status */}
              <div className={`flex items-center gap-2 p-4 rounded-lg ${
                recoveryResult.canRecover ? 'bg-green-500/10' : 'bg-red-500/10'
              }`}>
                {recoveryResult.canRecover ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-400" />
                    <span className="text-green-400">Funds found! You can recover them below.</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-400" />
                    <span className="text-red-400">No recoverable funds found for this wallet.</span>
                  </>
                )}
              </div>

              {/* Recovery Actions */}
              {recoveryResult.canRecover && connected && (
                <div className="space-y-3">
                  {recoveryResult.shieldWalletBalance > 0 && (
                    <button
                      onClick={transferFromShieldWallet}
                      disabled={loading}
                      className="w-full py-3 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Transfer {recoveryResult.shieldWalletBalance.toFixed(4)} SOL from Shield Wallet
                    </button>
                  )}
                  
                  {recoveryResult.privateBalance > 0 && (
                    <button
                      onClick={withdrawFromPool}
                      disabled={loading}
                      className="w-full py-3 bg-orange-500 text-white font-medium rounded-lg hover:bg-orange-600 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      Withdraw {recoveryResult.privateBalance.toFixed(4)} SOL from Privacy Pool
                    </button>
                  )}
                </div>
              )}

              {recoveryResult.canRecover && !connected && (
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 flex items-center gap-2">
                  <Info className="w-5 h-5 text-blue-400" />
                  <span className="text-blue-400">Connect your wallet to receive the recovered funds.</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 mb-4">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Success */}
        {success && (
          <div className="bg-green-500/10 border border-green-500/20 rounded-xl p-4 mb-4">
            <p className="text-green-400 text-sm">{success}</p>
          </div>
        )}

        {/* Help Section */}
        <div className="bg-ink/5 border border-hairline rounded-xl p-6">
          <h3 className="font-medium text-ink mb-3 flex items-center gap-2">
            <Info className="w-5 h-5 text-muted" />
            Understanding Wallet Types
          </h3>
          <ul className="text-sm text-muted space-y-2">
            <li><strong className="text-ink">Shield Wallet:</strong> Intermediate wallet used to break the funding trail before depositing to Privacy Cash pool.</li>
            <li><strong className="text-ink">Deployer Wallet:</strong> Ephemeral wallet that receives unshielded funds and creates tokens on Pump.fun.</li>
            <li>Both wallet types are automatically persisted to localStorage during the wizard flow.</li>
            <li>If the wizard fails at any step, you can recover funds from either wallet type here.</li>
            <li>Click "Rescan" above to check for any stored wallets with recoverable balances.</li>
          </ul>
        </div>
      </div>
    </div>
    </>
  );
}
