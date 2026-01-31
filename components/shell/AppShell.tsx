"use client";

import { ReactNode, useState } from "react";
import { Settings, Copy, Check, Wallet } from "lucide-react";
import { BottomNav } from "./BottomNav";
import { WalletDrawer } from "@/src/components/wallet/WalletDrawer";
import { useWallet } from "@/src/lib/wallet/WalletContext";

const CONTRACT_ADDRESS = "AGdGTQa8iRnSx4fQJehWo4Xwbh1bzTazs55R6Jwupump";

interface AppShellProps {
  children: ReactNode;
  title?: string;
  showSettings?: boolean;
}

export function AppShell({
  children,
  title = "∞8 infinite wealth",
  showSettings = true,
}: AppShellProps) {
  const [copied, setCopied] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const { status, solBalance } = useWallet();

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(CONTRACT_ADDRESS);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const truncatedAddress = `${CONTRACT_ADDRESS.slice(0, 4)}...${CONTRACT_ADDRESS.slice(-4)}`;

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-sm border-b border-hairline safe-top">
        <div className="max-w-[420px] mx-auto px-4 h-14 flex items-center justify-between">
          {/* Title */}
          <h1 className="font-display text-lg font-medium tracking-tight">
            {title}
          </h1>

          {/* Wallet & Settings */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => setWalletOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink/5 hover:bg-ink/10 transition-colors"
              aria-label="Open Wallet"
            >
              <Wallet className="w-4 h-4 text-ink" />
              {status === 'unlocked' && (
                <span className="text-xs font-mono text-muted">
                  {solBalance.toFixed(2)}
                </span>
              )}
            </button>
            {showSettings && (
              <button
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-ink/5 transition-colors"
                aria-label="Settings"
              >
                <Settings className="w-5 h-5 text-muted" />
              </button>
            )}
          </div>
        </div>

        {/* Contract address bar */}
        <div className="max-w-[420px] mx-auto px-4 pb-2">
          <button
            onClick={handleCopyAddress}
            className="w-full flex items-center justify-between px-3 py-1.5 bg-ink/5 rounded-md text-xs font-mono text-muted hover:bg-ink/10 transition-colors"
          >
            <span>CA: {truncatedAddress}</span>
            {copied ? (
              <Check className="w-3.5 h-3.5 text-ink" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto pb-20">
        <div className="max-w-[420px] mx-auto px-4 py-4">{children}</div>
      </main>

      {/* Bottom navigation */}
      <BottomNav />

      {/* Wallet Drawer */}
      <WalletDrawer isOpen={walletOpen} onClose={() => setWalletOpen(false)} />
    </div>
  );
}
