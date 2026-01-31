'use client';

import { ReactNode, useState, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletModal } from '@solana/wallet-adapter-react-ui';
import { 
  Wallet, 
  Calculator, 
  Shield, 
  Key, 
  ArrowDownToLine, 
  Rocket, 
  Send, 
  Receipt,
  Check,
  Loader2,
  AlertCircle,
  LogOut,
  ChevronDown,
  Briefcase
} from 'lucide-react';
import type { WizardStep, WizardStepStatus, WizardState } from '@/src/core/mocat/types';
import { WalletDrawer } from '@/src/components/wallet/WalletDrawer';
import { useWallet as useWebWallet } from '@/src/lib/wallet/WalletContext';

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

// Wallet indicator component
function WalletIndicator() {
  const { publicKey, connected, disconnect, wallet } = useWallet();
  const { setVisible } = useWalletModal();
  const [showMenu, setShowMenu] = useState(false);

  const handleDisconnect = useCallback(async () => {
    await disconnect();
    setShowMenu(false);
  }, [disconnect]);

  const handleSwitch = () => {
    setVisible(true);
    setShowMenu(false);
  };

  if (!connected || !publicKey) {
    return (
      <button
        onClick={() => setVisible(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm border border-hairline rounded-lg hover:bg-hairline/50 transition-colors text-muted hover:text-ink"
      >
        <Wallet className="w-4 h-4" />
        Connect
      </button>
    );
  }

  const shortenAddress = (address: string) => `${address.slice(0, 4)}...${address.slice(-4)}`;

  return (
    <div className="relative">
      <button
        onClick={() => setShowMenu(!showMenu)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm border border-hairline rounded-lg hover:bg-hairline/50 transition-colors"
      >
        {wallet?.adapter.icon ? (
          <Image 
            src={wallet.adapter.icon} 
            alt={wallet.adapter.name}
            width={16}
            height={16}
            className="rounded"
          />
        ) : (
          <Wallet className="w-4 h-4 text-ink" />
        )}
        <span className="font-mono text-xs">{shortenAddress(publicKey.toBase58())}</span>
        <ChevronDown className={`w-3 h-3 text-muted transition-transform ${showMenu ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      <AnimatePresence>
        {showMenu && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setShowMenu(false)}
            />
            
            {/* Menu */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute right-0 top-full mt-2 w-48 bg-paper border border-hairline rounded-lg shadow-xl z-50 overflow-hidden"
            >
              <div className="p-3 border-b border-hairline">
                <p className="text-xs text-muted">Connected with</p>
                <p className="text-sm font-medium">{wallet?.adapter.name}</p>
              </div>
              
              <button
                onClick={handleSwitch}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-muted hover:bg-hairline/50 hover:text-ink transition-colors"
              >
                <Wallet className="w-4 h-4" />
                Switch Wallet
              </button>
              
              <button
                onClick={handleDisconnect}
                className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Disconnect
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

interface WizardShellProps {
  state: WizardState;
  children: ReactNode;
}

const STEP_CONFIG: Record<WizardStep, { icon: typeof Wallet; label: string; description: string }> = {
  connect: { 
    icon: Wallet, 
    label: 'Connect', 
    description: 'Connect your Solana wallet'
  },
  quote: { 
    icon: Calculator, 
    label: 'Quote', 
    description: 'Check balance & get quote'
  },
  shield: { 
    icon: Shield, 
    label: 'Shield', 
    description: 'Deposit SOL into privacy pool'
  },
  deployer: { 
    icon: Key, 
    label: 'Deployer', 
    description: 'Generate token deployer wallet'
  },
  unshield: { 
    icon: ArrowDownToLine, 
    label: 'Unshield', 
    description: 'Withdraw to deployer wallet'
  },
  pumpfun: { 
    icon: Rocket, 
    label: 'Token TX', 
    description: 'Build Pump.fun transaction'
  },
  submit: { 
    icon: Send, 
    label: 'Submit', 
    description: 'Submit transaction to network'
  },
  receipt: { 
    icon: Receipt, 
    label: 'Receipt', 
    description: 'View transaction details'
  },
};

const STEPS_ORDER: WizardStep[] = ['connect', 'quote', 'shield', 'deployer', 'unshield', 'pumpfun', 'submit', 'receipt'];

function StepIndicator({ 
  step, 
  status, 
  isActive 
}: { 
  step: WizardStep; 
  status: WizardStepStatus; 
  isActive: boolean;
}) {
  const config = STEP_CONFIG[step];
  const Icon = config.icon;

  return (
    <div
      className={`
        flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200
        ${isActive ? 'bg-hairline/50' : ''}
        ${status === 'complete' ? 'opacity-100' : status === 'pending' ? 'opacity-40' : 'opacity-100'}
      `}
    >
      {/* Icon Circle */}
      <div
        className={`
          w-8 h-8 rounded-full flex items-center justify-center transition-all
          ${status === 'complete' ? 'bg-ink/10 text-ink' : ''}
          ${status === 'active' ? 'bg-ink/20 text-ink' : ''}
          ${status === 'error' ? 'bg-red-500/20 text-red-400' : ''}
          ${status === 'pending' ? 'bg-hairline text-muted' : ''}
        `}
      >
        {status === 'complete' ? (
          <Check className="w-4 h-4" />
        ) : status === 'active' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : status === 'error' ? (
          <AlertCircle className="w-4 h-4" />
        ) : (
          <Icon className="w-4 h-4" />
        )}
      </div>

      {/* Label */}
      <div className="hidden lg:block">
        <p className={`text-sm font-medium ${isActive ? 'text-ink' : 'text-muted'}`}>
          {config.label}
        </p>
      </div>
    </div>
  );
}

function ProgressBar({ progress }: { progress: number }) {
  return (
    <div className="h-1 bg-hairline rounded-full overflow-hidden">
      <motion.div
        className="h-full bg-ink"
        initial={{ width: 0 }}
        animate={{ width: `${progress}%` }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      />
    </div>
  );
}

// Web Wallet Button component
function WebWalletButton() {
  const [walletOpen, setWalletOpen] = useState(false);
  const { status, solBalance } = useWebWallet();

  return (
    <>
      <button
        onClick={() => setWalletOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 text-sm border border-hairline rounded-lg hover:bg-hairline/50 transition-colors"
        title="Web Wallet"
      >
        <Briefcase className="w-4 h-4 text-ink" />
        {status === 'unlocked' && (
          <span className="font-mono text-xs">{solBalance.toFixed(2)}</span>
        )}
      </button>
      <WalletDrawer isOpen={walletOpen} onClose={() => setWalletOpen(false)} />
    </>
  );
}

export function WizardShell({ state, children }: WizardShellProps) {
  const currentStepConfig = STEP_CONFIG[state.currentStep];

  return (
    <div className="min-h-screen bg-paper flex flex-col lg:flex-row">
      {/* Sidebar - Steps */}
      <aside className="lg:w-64 xl:w-72 border-b lg:border-b-0 lg:border-r border-hairline bg-paper/50 p-4 lg:p-6">
        <div className="mb-6">
          <Link href="/" className="flex items-center gap-2 group mb-4">
            <SpecterLogo size={32} />
            <span className="font-display text-lg tracking-wide">Specter</span>
          </Link>
          <h2 className="text-sm font-medium text-muted">Token Wizard</h2>
        </div>

        {/* Progress indicator */}
        {state.busy && (
          <div className="mb-4">
            <p className="text-xs text-muted mb-2">Progress: {state.progress}%</p>
            <ProgressBar progress={state.progress} />
          </div>
        )}

        {/* Steps list */}
        <nav className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-2 lg:pb-0">
          {STEPS_ORDER.map((step) => (
            <StepIndicator
              key={step}
              step={step}
              status={state.steps[step].status}
              isActive={state.currentStep === step}
            />
          ))}
        </nav>
        
        {/* Recovery Link */}
        <div className="hidden lg:block mt-6 pt-6 border-t border-hairline">
          <Link 
            href="/recover" 
            className="flex items-center gap-2 text-xs text-muted hover:text-ink transition-colors"
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Fund Recovery</span>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0">
        {/* Header */}
        <header className="border-b border-hairline px-6 py-4 bg-paper">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <currentStepConfig.icon className="w-5 h-5 text-ink" />
              <div>
                <h2 className="text-lg font-medium text-ink">{currentStepConfig.label}</h2>
                <p className="text-sm text-muted">{currentStepConfig.description}</p>
              </div>
            </div>
            
            {/* Wallet Indicators */}
            <div className="flex items-center gap-2">
              <WebWalletButton />
              <WalletIndicator />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={state.currentStep}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.2 }}
              className="max-w-2xl mx-auto"
            >
              {/* Error Display */}
              {state.error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-red-400">Error</p>
                      <p className="text-sm text-red-300 mt-1">{state.error}</p>
                    </div>
                  </div>
                </div>
              )}

              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
