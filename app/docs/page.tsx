'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { GhostWriting } from '@/src/components/GhostWriting';
import { 
  ArrowLeft, 
  Book, 
  Code, 
  Shield, 
  Zap, 
  Lock, 
  Key,
  Terminal,
  FileCode,
  Layers,
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  Menu,
  X
} from 'lucide-react';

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

const SECTIONS = [
  { id: 'manifesto', label: 'A Return to Privacy', icon: Book },
  { id: 'quickstart', label: 'Quick Start', icon: Zap },
  { id: 'architecture', label: 'Architecture', icon: Layers },
  { id: 'sdk', label: 'SDK Reference', icon: Code },
  { id: 'api', label: 'API Reference', icon: Terminal },
  { id: 'security', label: 'Security Model', icon: Shield },
] as const;

function CodeBlock({ 
  code, 
  language = 'typescript',
  filename 
}: { 
  code: string; 
  language?: string;
  filename?: string;
}) {
  const [copied, setCopied] = useState(false);
  
  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-[#111] border border-hairline rounded-lg overflow-hidden my-6">
      {filename && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-hairline bg-hairline/30">
          <div className="flex items-center gap-2">
            <FileCode className="w-4 h-4 text-muted" />
            <span className="text-sm text-muted font-mono">{filename}</span>
          </div>
          <button
            onClick={handleCopy}
            className="p-1.5 hover:bg-hairline rounded transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-ink" />
            ) : (
              <Copy className="w-4 h-4 text-muted" />
            )}
          </button>
        </div>
      )}
      <pre className="p-4 overflow-x-auto text-sm">
        <code className="text-muted font-mono whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}

function SidebarContent({ activeSection, onSectionChange }: { 
  activeSection: string; 
  onSectionChange: (section: string) => void;
}) {
  return (
    <>
      <Link href="/" className="flex items-center gap-2 mb-1 group">
        <SpecterLogo size={28} />
        <span className="font-display text-lg">Specter</span>
      </Link>
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted mb-8 ml-[36px]">Documentation</p>
      
      <nav className="space-y-1">
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onSectionChange(id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
              activeSection === id 
                ? 'bg-ink/10 text-ink' 
                : 'text-muted hover:text-ink hover:bg-hairline/50'
            }`}
          >
            <Icon className="w-4 h-4 flex-shrink-0" />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-8 pt-8 border-t border-hairline space-y-2">
        <Link
          href="/wizard"
          className="flex items-center gap-2 px-3 py-2.5 bg-ink text-paper rounded-lg text-sm font-medium hover:bg-ink/90 transition-colors"
        >
          <Zap className="w-4 h-4" />
          Launch App
        </Link>
        <Link
          href="/"
          className="flex items-center gap-2 px-3 py-2.5 text-muted rounded-lg text-sm hover:text-ink hover:bg-hairline/50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
      </div>
    </>
  );
}

function DocsSidebar({ activeSection, onSectionChange }: { 
  activeSection: string; 
  onSectionChange: (section: string) => void;
}) {
  return (
    <aside className="hidden lg:block w-64 flex-shrink-0 border-r border-hairline p-6 sticky top-0 h-screen overflow-y-auto">
      <SidebarContent activeSection={activeSection} onSectionChange={onSectionChange} />
    </aside>
  );
}

function MobileDocNav({ activeSection, onSectionChange }: {
  activeSection: string;
  onSectionChange: (section: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = SECTIONS.find(s => s.id === activeSection);

  return (
    <div className="lg:hidden sticky top-0 z-40 bg-paper/90 backdrop-blur-sm border-b border-hairline">
      <div className="flex items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2">
          <SpecterLogo size={24} />
          <span className="font-display text-base">Docs</span>
        </Link>

        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 px-3 py-1.5 text-sm border border-hairline rounded-lg hover:bg-hairline/50 transition-colors"
        >
          {current && (
            <>
              <current.icon className="w-4 h-4 text-muted" />
              <span className="text-muted max-w-[140px] truncate">{current.label}</span>
            </>
          )}
          {open ? <X className="w-4 h-4 ml-1" /> : <Menu className="w-4 h-4 ml-1" />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-hairline"
          >
            <div className="p-4">
              <SidebarContent
                activeSection={activeSection}
                onSectionChange={(id) => {
                  onSectionChange(id);
                  setOpen(false);
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ManifestoSection() {
  return (
    <div className="max-w-none">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="mb-16">
          <p className="text-[11px] uppercase tracking-[0.25em] text-muted mb-3">Manifesto</p>
          <h1 className="text-4xl md:text-5xl font-display mb-4 leading-tight">A Return to Privacy<br />on Solana</h1>
          <p className="text-muted text-lg max-w-xl">The philosophy behind Specter — why privacy matters, how it works, and what it enables for creators and earners on Solana.</p>
        </div>

        <div className="space-y-16">
          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">I</span>
              <h2 className="text-2xl font-display text-ink">The World Before</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>In the beginning, Solana promised freedom — speed without friction, markets without gatekeepers, creation without permission. And for a time, it delivered.</p>
              <blockquote className="pl-5 border-l-2 border-hairline py-1 space-y-1">
                <p>Every wallet became a ledger of intent.</p>
                <p>Every transaction became a confession.</p>
                <p>Every creator left footprints they could never erase.</p>
              </blockquote>
              <p>What began as transparency hardened into surveillance. To launch was to reveal. To succeed was to be mapped. To build was to become predictable.</p>
              <p className="text-ink font-medium">Solana became fast — but exposed.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">II</span>
              <h2 className="text-2xl font-display text-ink">The Call</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>For builders in the trenches, the problem became impossible to ignore. A single successful launch burned an identity forever. Capital sources were traced. Deployers were clustered. Strategies were copied before they could mature.</p>
              <p>Privacy wasn&apos;t missing because it was unwanted — it was missing because it was <span className="text-ink">hard</span>. Hard to build without bridges, without trust, without breaking composability.</p>
              <blockquote className="pl-5 border-l-2 border-hairline py-1 space-y-1">
                <p>Burner wallets. Manual fund shuffling.</p>
                <p>Off-chain workarounds. Opaque rituals.</p>
                <p>Risk without certainty.</p>
              </blockquote>
              <p>And when you finally wanted to <em>spend</em> your earnings, every off-ramp demanded your name, your face, your documents — permanently tying your on-chain wealth to your real-world identity.</p>
              <p className="text-ink font-medium">The system was asking for something better.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">III</span>
              <h2 className="text-2xl font-display text-ink">The Threshold</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>Specter begins at that threshold. Not as a mixer. Not as an obfuscation trick. But as a <span className="text-ink font-medium">shielded execution layer</span>, native to Solana, designed for how creators actually operate.</p>
              <div className="grid sm:grid-cols-3 gap-4 my-6">
                <div className="p-4 border border-hairline rounded-lg">
                  <p className="text-xs text-muted mb-1">Intent</p>
                  <p className="text-ink text-sm font-medium">Severed from identity</p>
                </div>
                <div className="p-4 border border-hairline rounded-lg">
                  <p className="text-xs text-muted mb-1">Speed</p>
                  <p className="text-ink text-sm font-medium">Moves with the chain</p>
                </div>
                <div className="p-4 border border-hairline rounded-lg">
                  <p className="text-xs text-muted mb-1">Trust</p>
                  <p className="text-ink text-sm font-medium">Replaced with proof</p>
                </div>
              </div>
              <p className="text-ink font-medium">Crossing into Specter means leaving the glass wallet behind.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">IV</span>
              <h2 className="text-2xl font-display text-ink">The Descent</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>Under the surface, Specter introduces a second reality — a private layer where value exists as notes, not balances. Where ownership is proven without being revealed. Where flows can be reshaped, merged, or redirected without leaving a trail.</p>
              <blockquote className="pl-5 border-l-2 border-hairline py-1 space-y-1">
                <p>Every movement is accounted for.</p>
                <p>Every transfer conserves value.</p>
                <p>Nothing is created, nothing is lost.</p>
              </blockquote>
              <p className="text-ink font-medium">But nothing is exposed.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">V</span>
              <h2 className="text-2xl font-display text-ink">The Ordeal</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>The hardest part was not hiding value. <span className="text-ink font-medium">It was hiding structure.</span> Most systems fail here — they hide amounts but leak patterns, hide addresses but expose timing, reduce privacy to a single input and a single output.</p>
              <p>Through <span className="text-ink font-medium">multi-vector privacy</span>, value can be consumed, split, merged, and redirected inside a single cryptographic proof. What appears on-chain is flat and unremarkable. What happens beneath is fluid and expressive.</p>
              <p className="text-ink font-medium">This is privacy not just of assets — but of strategy.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">VI</span>
              <h2 className="text-2xl font-display text-ink">The Reward</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p className="text-ink font-display text-xl">You can launch without being seen. You can spend without being traced.</p>
              <blockquote className="pl-5 border-l-2 border-hairline py-1 space-y-1">
                <p>A fresh deployer wallet, born without history. Privately funded. Unlinked to your capital.</p>
                <p>An instant debit card, loaded from your shielded balance. No KYC. No exchange. Apple&nbsp;Pay ready.</p>
              </blockquote>
              <p>Pump.fun launches look ordinary. Card purchases look ordinary. But nothing leads back to you.</p>
              <p className="text-ink font-medium">Your success no longer paints a target.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">VII</span>
              <h2 className="text-2xl font-display text-ink">The System</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>At its core, Specter is a <span className="text-ink">zero-knowledge shielded value layer</span>.</p>
              <div className="bg-hairline/30 border border-hairline rounded-lg p-6 my-2">
                <h4 className="text-[11px] uppercase tracking-[0.2em] text-muted mb-4">Cryptographic Primitives</h4>
                <div className="grid sm:grid-cols-2 gap-y-2.5 gap-x-6 text-sm">
                  {[
                    ['Pedersen commitments', 'blind value'],
                    ['Sparse Merkle trees', 'commit state'],
                    ['Nullifiers', 'prevent reuse'],
                    ['Poseidon hashing', 'circuit efficiency'],
                    ['Groth16 proofs', 'constant-time verification'],
                    ['Client-side generation', 'sovereignty'],
                  ].map(([name, purpose]) => (
                    <div key={name} className="flex items-center gap-2">
                      <div className="w-1 h-1 bg-ink rounded-full flex-shrink-0" />
                      <span><span className="text-ink">{name}</span> — {purpose}</span>
                    </div>
                  ))}
                </div>
              </div>
              <p>The chain verifies correctness. The client retains secrets. The network learns nothing it shouldn&apos;t.</p>
            </div>
          </section>

          <section>
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">VIII</span>
              <h2 className="text-2xl font-display text-ink">The Path Forward</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>Specter was built first for launchpad privacy and discreet spending. But it does not end there.</p>
              <blockquote className="pl-5 border-l-2 border-hairline py-1 space-y-1">
                <p>Shielded treasury operations. Private liquidity staging.</p>
                <p>Confidential multi-step execution. Composable privacy primitives.</p>
              </blockquote>
              <p className="text-ink font-medium">This is the beginning of a private Solana — not a fork, not a sidechain, but a layer that belongs.</p>
            </div>
          </section>

          <section className="bg-hairline/20 border border-hairline rounded-xl p-8">
            <div className="flex items-baseline gap-4 mb-6">
              <span className="font-mono text-xs text-muted">&bull;</span>
              <h2 className="text-2xl font-display text-ink">Epilogue</h2>
            </div>
            <div className="ml-8 space-y-4 text-muted leading-relaxed">
              <p>Every network matures in stages.</p>
              <blockquote className="pl-5 border-l-2 border-ink py-1">
                <p>First, speed. Then, scale. Then, control.</p>
                <p>And finally — <span className="text-ink font-medium">privacy</span>.</p>
              </blockquote>
              <p>Specter is that final step.</p>
              <p className="text-ink font-display text-2xl pt-2">Earn, spend, deploy — leave no trace.</p>
            </div>
          </section>
        </div>
      </motion.div>
    </div>
  );
}

// Quick Start Section
function QuickStartSection() {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-display mb-2">Quick Start</h1>
        <p className="text-muted text-xl mb-12">Get up and running with Specter in minutes.</p>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Prerequisites</h2>
          <ul className="space-y-2 text-muted mb-6">
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-ink" />
              Node.js 24+ (required for Privacy Cash SDK)
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-ink" />
              A Solana wallet (Phantom, Solflare, etc.)
            </li>
            <li className="flex items-center gap-2">
              <Check className="w-4 h-4 text-ink" />
              At least 0.08 SOL for a complete flow
            </li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Installation</h2>
          <p className="text-muted mb-4">Install the Privacy Cash SDK from GitHub:</p>
          <CodeBlock 
            language="bash"
            filename="Terminal"
            code={`npm install github:Privacy-Cash/privacy-cash-sdk`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Basic Usage</h2>
          <p className="text-muted mb-4">Initialize the Privacy Cash engine and shield funds:</p>
          <CodeBlock 
            language="typescript"
            filename="shield.ts"
            code={`import { PrivacyCash } from 'privacycash';
import { Keypair, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';

// Initialize connection
const connection = new Connection('https://api.mainnet-beta.solana.com');

// Your shield wallet (intermediate wallet for privacy)
const shieldWallet = Keypair.generate();

// Initialize Privacy Cash
const pc = new PrivacyCash({
  RPC_url: 'https://api.mainnet-beta.solana.com',
  owner: shieldWallet.secretKey,
  enableDebug: true,
});

// Deposit SOL into the privacy pool
const depositResult = await pc.deposit({
  lamports: 0.05 * LAMPORTS_PER_SOL, // 0.05 SOL
});

console.log('Deposit complete:', depositResult);`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Withdraw to Fresh Wallet</h2>
          <p className="text-muted mb-4">Unshield funds to a new deployer wallet with no on-chain history:</p>
          <CodeBlock 
            language="typescript"
            filename="unshield.ts"
            code={`import { PrivacyCash } from 'privacycash';
import { Keypair, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';

// Create a fresh deployer wallet
const deployerWallet = Keypair.generate();
console.log('Deployer address:', deployerWallet.publicKey.toBase58());

// Withdraw to deployer (generates ZK proof)
const withdrawResult = await pc.withdraw({
  lamports: 0.04 * LAMPORTS_PER_SOL,
  recipient: deployerWallet.publicKey,
});

console.log('Withdraw complete:', withdrawResult);
console.log('Deployer now has:', 0.04, 'SOL');
// The deployer has funds with NO visible connection to your main wallet!`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Complete Flow Example</h2>
          <p className="text-muted mb-4">Full privacy flow: Main Wallet → Shield Wallet → Privacy Pool → Deployer</p>
          <CodeBlock 
            language="typescript"
            filename="complete-flow.ts"
            code={`import { PrivacyCash } from 'privacycash';
import { 
  Keypair, 
  Connection, 
  PublicKey, 
  Transaction, 
  SystemProgram,
  sendAndConfirmTransaction,
  LAMPORTS_PER_SOL 
} from '@solana/web3.js';

async function privateTokenLaunch(mainWalletKeypair: Keypair) {
  const connection = new Connection('https://api.mainnet-beta.solana.com');
  
  // Step 1: Create intermediate shield wallet
  const shieldWallet = Keypair.generate();
  console.log('Shield wallet:', shieldWallet.publicKey.toBase58());
  
  // Step 2: Fund shield wallet from main wallet
  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: mainWalletKeypair.publicKey,
      toPubkey: shieldWallet.publicKey,
      lamports: 0.08 * LAMPORTS_PER_SOL,
    })
  );
  await sendAndConfirmTransaction(connection, tx, [mainWalletKeypair]);
  console.log('Shield wallet funded');
  
  // Step 3: Initialize Privacy Cash with shield wallet
  const pc = new PrivacyCash({
    RPC_url: 'https://api.mainnet-beta.solana.com',
    owner: shieldWallet.secretKey,
    enableDebug: true,
  });
  
  // Step 4: Deposit to privacy pool
  await pc.deposit({ lamports: 0.07 * LAMPORTS_PER_SOL });
  console.log('Deposited to privacy pool');
  
  // Step 5: Create fresh deployer
  const deployer = Keypair.generate();
  console.log('Deployer:', deployer.publicKey.toBase58());
  
  // Step 6: Withdraw to deployer (ZK proof generated)
  await pc.withdraw({
    lamports: 0.06 * LAMPORTS_PER_SOL,
    recipient: deployer.publicKey,
  });
  console.log('Unshielded to deployer');
  
  // Step 7: Deployer now has ~0.06 SOL with NO visible link
  // Use deployer to create token on Pump.fun!
  
  return {
    deployerPublicKey: deployer.publicKey.toBase58(),
    deployerSecretKey: Array.from(deployer.secretKey),
  };
}`}
          />
        </section>

        <div className="bg-hairline/30 border border-hairline rounded-xl p-6">
          <h3 className="text-lg font-medium text-ink mb-2">Ready to launch?</h3>
          <p className="text-muted mb-4">Use the Specter wizard for a guided experience with automatic wallet management and recovery.</p>
          <Link
            href="/wizard"
            className="inline-flex items-center gap-2 px-4 py-2 bg-ink text-paper rounded-lg text-sm font-medium hover:bg-ink/90 transition-colors"
          >
            Launch Wizard
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </motion.div>
    </div>
  );
}

// Architecture Section
function ArchitectureSection() {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-display mb-2">Architecture</h1>
        <p className="text-muted text-xl mb-12">How Specter provides privacy on Solana.</p>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Privacy Flow</h2>
          <div className="bg-hairline/30 border border-hairline rounded-xl p-6 mb-6">
            <div className="flex items-center justify-between text-sm">
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center mx-auto mb-2">
                  <span className="text-ink font-mono">1</span>
                </div>
                <p className="font-medium text-ink">Main Wallet</p>
                <p className="text-xs text-muted">Public identity</p>
              </div>
              <ChevronRight className="w-6 h-6 text-muted" />
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center mx-auto mb-2">
                  <span className="text-ink font-mono">2</span>
                </div>
                <p className="font-medium text-ink">Shield Wallet</p>
                <p className="text-xs text-muted">Intermediate</p>
              </div>
              <ChevronRight className="w-6 h-6 text-muted" />
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center mx-auto mb-2">
                  <Lock className="w-5 h-5 text-ink" />
                </div>
                <p className="font-medium text-ink">Privacy Pool</p>
                <p className="text-xs text-muted">ZK Shielded</p>
              </div>
              <ChevronRight className="w-6 h-6 text-muted" />
              <div className="text-center p-4">
                <div className="w-12 h-12 rounded-full bg-ink/10 flex items-center justify-center mx-auto mb-2">
                  <Key className="w-5 h-5 text-ink" />
                </div>
                <p className="font-medium text-ink">Deployer</p>
                <p className="text-xs text-muted">No visible link</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">The Note Model</h2>
          <p className="text-muted mb-4">
            Specter uses a UTXO-like &quot;note&quot; model where value exists as encrypted notes 
            rather than account balances. Each note contains:
          </p>
          <CodeBlock 
            language="typescript"
            filename="types.ts"
            code={`interface Note {
  // Value committed with Pedersen commitment
  amount: bigint;
  blinding: bigint;  // Random blinding factor
  
  // Ownership
  owner: PublicKey;  // Derived from keypair
  
  // State tracking
  commitment: string;  // Poseidon hash of note data
  nullifier: string;   // Prevents double-spend
  index: number;       // Position in Merkle tree
}`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Zero-Knowledge Proofs</h2>
          <p className="text-muted mb-4">
            When withdrawing, the client generates a Groth16 proof that demonstrates:
          </p>
          <ul className="space-y-2 text-muted mb-6">
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2" />
              <span>Knowledge of a valid note in the Merkle tree</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2" />
              <span>Ownership of the note&apos;s private key</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2" />
              <span>Correct nullifier computation (prevents reuse)</span>
            </li>
            <li className="flex items-start gap-2">
              <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2" />
              <span>Value conservation (outputs ≤ inputs)</span>
            </li>
          </ul>
          <p className="text-muted">
            The proof reveals <span className="text-ink">nothing</span> about which deposit 
            the withdrawal came from.
          </p>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">On-Chain Components</h2>
          <CodeBlock 
            language="rust"
            filename="program.rs (simplified)"
            code={`// Deposit: Add commitment to Merkle tree
pub fn deposit(ctx: Context<Deposit>, commitment: [u8; 32], amount: u64) -> Result<()> {
    // Verify SOL transfer
    // Insert commitment into sparse Merkle tree
    // Emit deposit event for indexing
}

// Withdraw: Verify proof and transfer
pub fn withdraw(
    ctx: Context<Withdraw>,
    proof: Groth16Proof,
    nullifier: [u8; 32],
    recipient: Pubkey,
    amount: u64,
) -> Result<()> {
    // Verify nullifier not already used
    // Verify Groth16 proof against verification key
    // Mark nullifier as spent
    // Transfer SOL to recipient
}`}
          />
        </section>
      </motion.div>
    </div>
  );
}

// SDK Reference Section
function SDKSection() {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-display mb-2">SDK Reference</h1>
        <p className="text-muted text-xl mb-12">Complete API documentation for the Privacy Cash SDK.</p>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">PrivacyCash Class</h2>
          <CodeBlock 
            language="typescript"
            filename="sdk.ts"
            code={`import { PrivacyCash } from 'privacycash';

// Constructor
const pc = new PrivacyCash({
  RPC_url: string;           // Solana RPC endpoint
  owner: Uint8Array;         // Wallet secret key (64 bytes)
  enableDebug?: boolean;     // Enable console logging
});`}
          />
        </section>

        <section className="mb-12">
          <h3 className="text-xl font-display text-ink mb-4">deposit()</h3>
          <p className="text-muted mb-4">Deposit SOL into the privacy pool.</p>
          <CodeBlock 
            language="typescript"
            filename="deposit.ts"
            code={`interface DepositParams {
  lamports: number;  // Amount in lamports (1 SOL = 1e9 lamports)
}

interface DepositResult {
  signature?: string;       // Transaction signature
  commitment: string;       // Note commitment (save this!)
  nullifier: string;        // Note nullifier
  noteIndex: number;        // Position in Merkle tree
}

// Usage
const result = await pc.deposit({ lamports: 50_000_000 }); // 0.05 SOL`}
          />
        </section>

        <section className="mb-12">
          <h3 className="text-xl font-display text-ink mb-4">withdraw()</h3>
          <p className="text-muted mb-4">Withdraw SOL from the privacy pool to any address.</p>
          <CodeBlock 
            language="typescript"
            filename="withdraw.ts"
            code={`interface WithdrawParams {
  lamports: number;         // Amount in lamports
  recipient: PublicKey;     // Destination address
}

interface WithdrawResult {
  signature?: string;       // Transaction signature
  isPartial: boolean;       // True if partial withdrawal
}

// Usage - ZK proof generated automatically
const result = await pc.withdraw({
  lamports: 40_000_000,     // 0.04 SOL
  recipient: deployerPubkey,
});`}
          />
        </section>

        <section className="mb-12">
          <h3 className="text-xl font-display text-ink mb-4">getPrivateBalance()</h3>
          <p className="text-muted mb-4">Check your shielded balance in the privacy pool.</p>
          <CodeBlock 
            language="typescript"
            filename="balance.ts"
            code={`// Returns total unspent balance across all notes
const balance = await pc.getPrivateBalance();
console.log('Private balance:', balance, 'lamports');
console.log('Private balance:', balance / 1e9, 'SOL');`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Error Handling</h2>
          <CodeBlock 
            language="typescript"
            filename="errors.ts"
            code={`try {
  await pc.deposit({ lamports: 50_000_000 });
} catch (error) {
  if (error.message.includes('insufficient funds')) {
    console.error('Not enough SOL in wallet');
  } else if (error.message.includes('simulation failed')) {
    console.error('Transaction simulation failed - check rent');
  } else {
    console.error('Deposit failed:', error.message);
  }
}

try {
  await pc.withdraw({ lamports: 100_000_000, recipient });
} catch (error) {
  if (error.message.includes('insufficient balance')) {
    console.error('Not enough shielded balance');
  } else {
    console.error('Withdraw failed:', error.message);
  }
}`}
          />
        </section>
      </motion.div>
    </div>
  );
}

// API Reference Section
function APISection() {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-display mb-2">API Reference</h1>
        <p className="text-muted text-xl mb-12">Specter server-side API endpoints.</p>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">POST /api/privacycash/deposit</h2>
          <p className="text-muted mb-4">Deposit SOL into the privacy pool.</p>
          <CodeBlock 
            language="typescript"
            filename="Request"
            code={`{
  "ownerSecretKey": number[];  // 64-byte secret key as array
  "lamports": number;          // Amount in lamports
  "cluster": "mainnet-beta" | "devnet";
}`}
          />
          <CodeBlock 
            language="typescript"
            filename="Response"
            code={`{
  "signature": string | undefined;
  "lamports": number;
  "publicKey": string;
  "durationMs": number;
  "commitment": string;
  "noteIndex": number;
}`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">POST /api/privacycash/withdraw</h2>
          <p className="text-muted mb-4">Withdraw from privacy pool to recipient address.</p>
          <CodeBlock 
            language="typescript"
            filename="Request"
            code={`{
  "ownerSecretKey": number[];  // 64-byte secret key as array
  "recipientAddress": string;  // Base58 Solana address
  "lamports": number;          // Amount in lamports
  "cluster": "mainnet-beta" | "devnet";
}`}
          />
          <CodeBlock 
            language="typescript"
            filename="Response"
            code={`{
  "signature": string | undefined;
  "lamports": number;
  "recipientAddress": string;
  "isPartial": boolean;
  "durationMs": number;
}`}
          />
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">POST /api/privacycash/balance</h2>
          <p className="text-muted mb-4">Query private balance in the pool.</p>
          <CodeBlock 
            language="typescript"
            filename="Request"
            code={`{
  "ownerSecretKey": number[];  // 64-byte secret key as array
  "cluster": "mainnet-beta" | "devnet";
}`}
          />
          <CodeBlock 
            language="typescript"
            filename="Response"
            code={`{
  "balance": number;  // Balance in lamports
  "balanceSOL": number;  // Balance in SOL
}`}
          />
        </section>
      </motion.div>
    </div>
  );
}

// Security Section
function SecuritySection() {
  return (
    <div>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h1 className="text-4xl font-display mb-2">Security Model</h1>
        <p className="text-muted text-xl mb-12">Understanding Specter&apos;s security guarantees.</p>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Threat Model</h2>
          <div className="space-y-4">
            <div className="bg-hairline/30 border border-hairline rounded-lg p-4">
              <h4 className="font-medium text-ink mb-2">What Specter Protects Against</h4>
              <ul className="space-y-1 text-muted text-sm">
                <li>• On-chain transaction graph analysis</li>
                <li>• Deposit-to-withdrawal linkage</li>
                <li>• Deployer wallet tracing to funding source</li>
                <li>• Amount correlation attacks (with sufficient anonymity set)</li>
              </ul>
            </div>
            <div className="bg-hairline/30 border border-hairline rounded-lg p-4">
              <h4 className="font-medium text-ink mb-2">What Specter Does NOT Protect Against</h4>
              <ul className="space-y-1 text-muted text-sm">
                <li>• Timing analysis if deposit/withdraw happens in same block</li>
                <li>• Off-chain information leakage (IP, browser fingerprint)</li>
                <li>• Social engineering or key compromise</li>
                <li>• Unique amount attacks (avoid withdrawing exact deposit amounts)</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Best Practices</h2>
          <ul className="space-y-3 text-muted">
            <li className="flex items-start gap-2">
              <Check className="w-5 h-5 text-ink flex-shrink-0 mt-0.5" />
              <span><span className="text-ink font-medium">Wait between deposit and withdraw</span> — at least a few blocks to increase anonymity set</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-5 h-5 text-ink flex-shrink-0 mt-0.5" />
              <span><span className="text-ink font-medium">Don&apos;t withdraw exact amounts</span> — withdraw slightly less to avoid amount correlation</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-5 h-5 text-ink flex-shrink-0 mt-0.5" />
              <span><span className="text-ink font-medium">Use the shield wallet pattern</span> — never deposit directly from your main wallet</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-5 h-5 text-ink flex-shrink-0 mt-0.5" />
              <span><span className="text-ink font-medium">Backup your keys</span> — store shield wallet and deployer keys securely</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-5 h-5 text-ink flex-shrink-0 mt-0.5" />
              <span><span className="text-ink font-medium">Use VPN/Tor</span> — protect against IP-based correlation</span>
            </li>
          </ul>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-display text-ink mb-4">Key Management</h2>
          <CodeBlock 
            language="typescript"
            filename="key-backup.ts"
            code={`// Always backup your ephemeral wallets!

// Shield wallet - needed to withdraw from pool
const shieldWallet = Keypair.generate();
const shieldBackup = {
  publicKey: shieldWallet.publicKey.toBase58(),
  secretKey: Array.from(shieldWallet.secretKey),
  purpose: 'shield',
  createdAt: Date.now(),
};

// Deployer wallet - owns your token
const deployer = Keypair.generate();
const deployerBackup = {
  publicKey: deployer.publicKey.toBase58(),
  secretKey: Array.from(deployer.secretKey),
  purpose: 'deployer',
  createdAt: Date.now(),
};

// Save to secure location
localStorage.setItem('specter_backup', JSON.stringify({
  shield: shieldBackup,
  deployer: deployerBackup,
}));

// Or export to file
const blob = new Blob([JSON.stringify(deployerBackup, null, 2)]);
// ... download blob`}
          />
        </section>
      </motion.div>
    </div>
  );
}

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState('manifesto');

  const renderSection = () => {
    switch (activeSection) {
      case 'manifesto':
        return <ManifestoSection />;
      case 'quickstart':
        return <QuickStartSection />;
      case 'architecture':
        return <ArchitectureSection />;
      case 'sdk':
        return <SDKSection />;
      case 'api':
        return <APISection />;
      case 'security':
        return <SecuritySection />;
      default:
        return <ManifestoSection />;
    }
  };

  return (
    <>
      <GhostWriting variant="subtle" />
      <div className="min-h-screen bg-paper text-ink relative z-10">
        <MobileDocNav activeSection={activeSection} onSectionChange={setActiveSection} />
        <div className="flex">
          <DocsSidebar activeSection={activeSection} onSectionChange={setActiveSection} />
          <main className="flex-1 min-w-0 px-5 py-8 sm:px-8 lg:px-12 lg:py-12 max-w-4xl">
            {renderSection()}
          </main>
        </div>
      </div>
    </>
  );
}
