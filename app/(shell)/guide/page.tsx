"use client";

import { ExternalLink, AlertTriangle, Wallet, ArrowRight, ShoppingCart } from "lucide-react";

const CONTRACT_ADDRESS = "AGdGTQa8iRnSx4fQJehWo4Xwbh1bzTazs55R6Jwupump";

function StepCard({
  step,
  title,
  description,
  link,
  linkText,
}: {
  step: number;
  title: string;
  description: string;
  link?: string;
  linkText?: string;
}) {
  return (
    <div className="border border-hairline rounded-lg p-4">
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-ink text-paper flex items-center justify-center text-sm font-mono font-semibold flex-shrink-0">
          {step}
        </div>
        <div className="flex-1">
          <h3 className="font-medium mb-1">{title}</h3>
          <p className="text-sm text-muted mb-3">{description}</p>
          {link && (
            <a
              href={link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
            >
              {linkText || "Learn more"}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GuidePage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-semibold mb-2">
          How to Buy ∞8
        </h1>
        <p className="text-sm text-muted">
          Step-by-step guide to acquire infinite wealth (∞8) tokens
        </p>
      </div>

      {/* Contract address */}
      <div className="border border-hairline rounded-lg p-4 bg-ink/[0.02]">
        <div className="text-xs text-muted mb-1">Contract Address (CA)</div>
        <div className="font-mono text-sm break-all">{CONTRACT_ADDRESS}</div>
      </div>

      {/* Steps */}
      <div className="space-y-3">
        <StepCard
          step={1}
          title="Get a Solana Wallet"
          description="Download Phantom, the most popular Solana wallet. It's available as a browser extension and mobile app."
          link="https://phantom.app"
          linkText="Get Phantom"
        />

        <StepCard
          step={2}
          title="Fund Your Wallet"
          description="Buy SOL from an exchange like Coinbase, Binance, or Kraken, then send it to your Phantom wallet address."
          link="https://www.coinbase.com"
          linkText="Buy SOL"
        />

        <StepCard
          step={3}
          title="Connect to a DEX"
          description="Visit Jupiter or Raydium to swap your SOL for ∞8 tokens. These are decentralized exchanges on Solana."
          link="https://jup.ag"
          linkText="Open Jupiter"
        />

        <StepCard
          step={4}
          title="Swap for ∞8"
          description="Paste the contract address above into the search. Set slippage to 1-5%, enter the amount, and swap!"
        />
      </div>

      {/* Quick links */}
      <div className="border border-hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-hairline">
          <h3 className="font-medium">Quick Links</h3>
        </div>
        <div className="divide-y divide-hairline">
          <a
            href="https://phantom.app"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 hover:bg-ink/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <Wallet className="w-5 h-5 text-muted" />
              <span className="text-sm">Phantom Wallet</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted" />
          </a>
          <a
            href="https://jup.ag"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 hover:bg-ink/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <ShoppingCart className="w-5 h-5 text-muted" />
              <span className="text-sm">Jupiter Exchange</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted" />
          </a>
          <a
            href="https://pump.fun"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-4 py-3 hover:bg-ink/[0.02] transition-colors"
          >
            <div className="flex items-center gap-3">
              <ShoppingCart className="w-5 h-5 text-muted" />
              <span className="text-sm">Pump.fun</span>
            </div>
            <ArrowRight className="w-4 h-4 text-muted" />
          </a>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="border border-hairline rounded-lg p-4 bg-ink/[0.02]">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-muted flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-medium mb-2">Important Disclaimer</h3>
            <div className="text-sm text-muted space-y-2">
              <p>
                This app is for <strong>tracking and entertainment purposes only</strong>. 
                We do not provide financial advice.
              </p>
              <p>
                Meme coins are extremely volatile and risky. Only invest what you 
                can afford to lose. The prediction game uses virtual points with 
                no real value.
              </p>
              <p>
                Always do your own research (DYOR) before making any investment 
                decisions. Never share your seed phrase with anyone.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* About section */}
      <div className="border border-hairline rounded-lg p-5 space-y-4">
        <h3 className="font-display text-lg font-semibold">About ∞8</h3>
        
        <p className="text-sm text-muted leading-relaxed">
          ∞8 is our shorthand for the thing every trader, builder, and believer 
          chases: wealth that compounds without an endpoint.
        </p>

        <p className="text-sm text-muted leading-relaxed">
          We built ∞8 for people who don&apos;t want noise — they want signal. A sleek, 
          black-and-white interface that turns the market into a simple choice: up or 
          down, right now. No gimmicks, no clutter, no motivational posters. Just price, 
          timing, and outcome.
        </p>

        <p className="text-sm text-ink font-medium italic">
          This is a game of attention and conviction.<br />
          So we stripped everything else away.
        </p>

        <p className="text-sm text-muted leading-relaxed">
          ∞8 tracks the pulse in real time, lets you commit to a direction, and keeps 
          score like a ledger: wins, streaks, accuracy, points. It&apos;s fast, mobile-first, 
          and designed to feel like an instrument — not a social feed.
        </p>

        <p className="text-sm text-muted leading-relaxed">
          We&apos;re not here to promise miracles. Markets don&apos;t reward hope. They reward clarity.
        </p>

        <div className="py-3 border-t border-b border-hairline">
          <p className="text-sm font-medium mb-3">∞8 is "infinite wealth" as a mindset:</p>
          <ul className="text-sm text-muted space-y-1.5">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-ink rounded-full" />
              Discipline over dopamine
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-ink rounded-full" />
              Compounding over hype
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-ink rounded-full" />
              Consistency over chaos
            </li>
          </ul>
        </div>

        <p className="text-sm text-muted leading-relaxed">
          If you move with precision, the curve bends.<br />
          <span className="text-ink font-medium">∞8 exists to help you do that — one clean decision at a time.</span>
        </p>
      </div>

      {/* Footer links */}
      <div className="text-center text-xs text-muted space-y-2 pb-4">
        <p>Version 1.0.0</p>
        <p>© 2026 ∞8 infinite wealth</p>
      </div>
    </div>
  );
}
