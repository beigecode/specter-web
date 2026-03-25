'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useScroll, useTransform, AnimatePresence } from 'framer-motion';
import { Wallet, Menu, X, Download, CreditCard, Zap, Shield, Send, Smartphone, ArrowRightLeft, Lock, Gauge } from 'lucide-react';
import { WalletDrawer } from '@/src/components/wallet/WalletDrawer';
import { useWallet as useWebWallet } from '@/src/lib/wallet/WalletContext';

function PumpFunIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M21.89 184.25C-2.02 162.08-3.42 124.73 18.75 100.82L94.76 18.89C116.93-5.02 154.28-6.42 178.18 15.75C202.09 37.92 203.49 75.27 181.32 99.18L105.31 181.12C83.14 205.02 45.79 206.42 21.89 184.25Z" fill="currentColor"/>
      <path fillRule="evenodd" clipRule="evenodd" d="M140.34 130.23L174.78 93.11C193.6 72.82 192.41 41.11 172.12 22.29C151.83 3.47 120.12 4.66 101.3 24.95L66.87 62.07L140.34 130.23ZM181.32 99.18C203.49 75.27 202.09 37.92 178.18 15.75C154.28-6.42 116.93-5.02 94.76 18.89L54.26 62.55L140.81 142.84L181.32 99.18Z" fill="currentColor" opacity="0.5"/>
      <path fillRule="evenodd" clipRule="evenodd" d="M25.29 106.89L60.8 68.61L54.26 62.55L18.75 100.82C-3.42 124.73-2.02 162.08 21.89 184.25C45.79 206.42 83.14 205.02 105.31 181.12L140.81 142.84L134.28 136.77L98.77 175.05C79.95 195.34 48.24 196.53 27.95 177.71C7.66 158.89 6.47 127.18 25.29 106.89Z" fill="currentColor" opacity="0.7"/>
    </svg>
  );
}

function ChromeIcon({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="3"/>
      <circle cx="24" cy="24" r="8" fill="currentColor" opacity="0.6"/>
      <path d="M24 16h16.5M14 30L5.5 15.5M19 33l-2.5 13" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" opacity="0.35"/>
    </svg>
  );
}

const CHROME_WEB_STORE_URL = 'https://chromewebstore.google.com/detail/specter-wallet/mafodfckpfcodcjjiaaedcffkldakjbl';
const PRIVACY_CASH_AUDITS_URL = 'https://github.com/Privacy-Cash/privacy-cash/tree/main/audits';
const PRIVACY_CASH_AUDITS = [
  {
    firm: 'Accretion',
    scope: 'USDC',
    date: 'Dec 8, 2025',
    href: 'https://github.com/Privacy-Cash/privacy-cash/blob/main/audits/Accretion%20Audit%20Report%20(USDC).pdf',
  },
  {
    firm: 'Kriko',
    scope: 'SPL',
    date: 'Dec 18, 2025',
    href: 'https://github.com/Privacy-Cash/privacy-cash/blob/main/audits/Kriko%20Audit%20Report%20(SPL).pdf',
  },
  {
    firm: 'Veridise',
    scope: 'USDC + SOL',
    date: 'Dec 8, 2025',
    href: 'https://github.com/Privacy-Cash/privacy-cash/blob/main/audits/Veridise%20Audit%20Report%20(USDC%2BSOL).pdf',
  },
  {
    firm: 'Zigtur',
    scope: 'USDC + SPL',
    date: 'Feb 10, 2026',
    href: 'https://github.com/Privacy-Cash/privacy-cash/blob/main/audits/Zigtur%20Audit%20Report%20(USDC%20%2B%20SPL).pdf',
  },
] as const;

// Specter Logo component
function SpecterLogo({ size = 24, className = '' }: { size?: number; className?: string }) {
  return (
    <Image
      src="/specter-white.png"
      alt="Specter"
      width={size}
      height={size}
      className={`object-contain ${className}`}
    />
  );
}

// Animated gradient orb
function GradientOrb() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      <motion.div
        className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%)',
        }}
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.15, 0.25, 0.15],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </div>
  );
}

// Ghost writing on the wall effect - positioned ABOVE the headline
function GhostWriting() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  // Positions spread out ABOVE the headline area
  // Using viewport-relative positioning for better spacing
  const ghostTexts = [
    // Far left, high up
    { 
      text: "Tap to pay. Leave no trace.", 
      top: "15%", 
      left: "8%", 
      rotation: -8, 
      delay: 0,
      size: "1.4rem"
    },
    // Center-left, above headline
    { 
      text: "Invisible by default.", 
      top: "22%", 
      left: "30%", 
      rotation: 5, 
      delay: 2.5,
      size: "1.2rem"
    },
    // Center-right, staggered height
    { 
      text: "Specter is your secret friend.", 
      top: "12%", 
      left: "55%", 
      rotation: -4, 
      delay: 1.2,
      size: "1.3rem"
    },
    // Far right
    { 
      text: "Use wisely.", 
      top: "20%", 
      left: "82%", 
      rotation: 10, 
      delay: 3.5,
      size: "1.1rem"
    },
  ];

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      {ghostTexts.map((ghost, i) => (
        <motion.div
          key={i}
          className="absolute whitespace-nowrap font-handwriting"
          style={{
            top: ghost.top,
            left: ghost.left,
            rotate: ghost.rotation,
            fontSize: ghost.size,
          }}
          initial={{ opacity: 0 }}
          animate={{ 
            opacity: [0, 0.25, 0.08, 0.35, 0.12, 0.28, 0.05, 0.2, 0.1, 0],
          }}
          transition={{
            duration: 10,
            delay: ghost.delay + 0.5,
            repeat: Infinity,
            repeatDelay: 3,
            ease: 'easeInOut',
          }}
        >
          <motion.span
            animate={{
              x: [0, 3, -2, 2, 0],
              y: [0, -2, 1, -1, 0],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className="inline-block text-ink/40"
            style={{
              textShadow: '0 0 30px rgba(255,255,255,0.4), 0 0 60px rgba(255,255,255,0.15)',
            }}
          >
            {ghost.text}
          </motion.span>
        </motion.div>
      ))}
    </div>
  );
}

// Section divider
function Divider() {
  return (
    <div className="w-full max-w-xs mx-auto py-16 flex items-center justify-center gap-4">
      <div className="h-px flex-1 bg-hairline" />
      <div className="w-2 h-2 rotate-45 border border-hairline" />
      <div className="h-px flex-1 bg-hairline" />
    </div>
  );
}

// Fade in animation wrapper
function FadeIn({ 
  children, 
  delay = 0,
  className = ''
}: { 
  children: React.ReactNode; 
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-100px' }}
      transition={{ duration: 0.6, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// Feature card
function FeatureCard({ 
  title, 
  description,
  icon: Icon,
  delay = 0
}: { 
  title: string; 
  description: string;
  icon?: React.ComponentType<{ className?: string }>;
  delay?: number;
}) {
  return (
    <FadeIn delay={delay}>
      <div className="p-6 border border-hairline rounded-lg hover:border-muted transition-colors duration-300 group">
        {Icon && (
          <div className="w-9 h-9 rounded-lg border border-hairline flex items-center justify-center mb-4 group-hover:border-muted transition-colors">
            <Icon className="w-4 h-4 text-muted group-hover:text-ink transition-colors" />
          </div>
        )}
        <h3 className="font-display text-lg mb-2 group-hover:text-white transition-colors">
          {title}
        </h3>
        <p className="text-muted text-sm leading-relaxed">
          {description}
        </p>
      </div>
    </FadeIn>
  );
}

// Step card for how it works
function StepCard({ 
  number, 
  title, 
  description,
  delay = 0
}: { 
  number: number;
  title: string; 
  description: string;
  delay?: number;
}) {
  return (
    <FadeIn delay={delay} className="flex gap-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full border border-hairline flex items-center justify-center font-mono text-sm text-muted">
        {number}
      </div>
      <div className="flex-1 pt-1">
        <h3 className="font-display text-base mb-1">{title}</h3>
        <p className="text-muted text-sm leading-relaxed">{description}</p>
      </div>
    </FadeIn>
  );
}

export default function LandingPage() {
  const [walletOpen, setWalletOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { status, solBalance } = useWebWallet();
  const { scrollY } = useScroll();
  const heroOpacity = useTransform(() => {
    const pixels = scrollY.get();
    if (!Number.isFinite(pixels)) return 1;
    const clamped = Math.min(Math.max(pixels / 300, 0), 1);
    return 1 - clamped;
  });
  const heroScale = useTransform(() => {
    const pixels = scrollY.get();
    if (!Number.isFinite(pixels)) return 1;
    const clamped = Math.min(Math.max(pixels / 300, 0), 1);
    return 1 - clamped * 0.05;
  });

  return (
    <main className="min-h-screen bg-paper text-ink">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-hairline bg-paper/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2.5 group">
            <SpecterLogo size={56} className="h-14 w-14 opacity-85 group-hover:opacity-100 transition-opacity sm:h-16 sm:w-16" />
            <span className="font-display text-xl sm:text-2xl tracking-wide">Specter</span>
          </Link>
          
          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-6">
            {/* Web Wallet Button with Popover */}
            <div className="relative group">
              <button
                onClick={() => setWalletOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm border border-hairline rounded-lg hover:bg-hairline/50 transition-colors text-muted hover:text-ink"
              >
                <Wallet className="w-4 h-4" />
                {status === 'unlocked' ? (
                  <span className="font-mono text-xs">{solBalance.toFixed(2)} SOL</span>
                ) : (
                  <span>Specter Wallet</span>
                )}
              </button>
              
              {/* Hover Popover */}
              <div className="absolute top-full right-0 mt-3 w-72 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 pointer-events-none z-50">
                <div className="bg-[#111] border border-hairline rounded-lg p-4 shadow-xl">
                  <div className="absolute -top-2 right-6 w-3 h-3 bg-[#111] border-l border-t border-hairline rotate-45" />
                  <p className="text-xs text-ink font-medium mb-2">Instant NO-KYC Virtual Cards</p>
                  <p className="text-xs text-muted leading-relaxed mb-3">
                    Issue Visa & Mastercard instantly, no KYC required. Spend SOL anywhere cards are accepted with no trace.
                  </p>
                  <div className="flex items-center gap-3">
                    {/* Apple Pay */}
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-white/10 rounded">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17.0425 12.5713C17.0298 10.7989 17.8548 9.52511 19.5174 8.60636C18.5674 7.28136 17.1048 6.55011 15.1674 6.40011C13.3299 6.25636 11.3174 7.46261 10.5924 7.46261C9.82986 7.46261 8.06736 6.45011 6.65736 6.45011C3.74236 6.50011 0.642357 8.65636 0.642357 12.8189C0.642357 14.0626 0.867357 15.3501 1.31736 16.6814C1.91736 18.4439 4.01736 22.8939 6.21736 22.8189C7.52986 22.7876 8.45486 21.9064 10.1549 21.9064C11.8049 21.9064 12.6674 22.8189 14.1299 22.8189C16.3549 22.7876 18.2674 18.7501 18.8424 16.9814C15.6299 15.4689 17.0425 12.6651 17.0425 12.5713ZM14.0424 4.68761C15.4174 3.06886 15.2799 1.60011 15.2299 1.10011C14.0174 1.16886 12.6049 1.91886 11.8049 2.85636C10.9299 3.85636 10.4174 5.08136 10.5299 6.38136C11.8424 6.48136 13.0424 5.81886 14.0424 4.68761Z"/>
                      </svg>
                      <span className="text-[10px] font-medium">Pay</span>
                    </div>
                    {/* Google Pay */}
                    <div className="flex items-center gap-1.5 px-2 py-1 bg-white/10 rounded">
                      <svg className="w-4 h-4" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M12.24 10.285V14.4h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.574s3.345-7.574 7.439-7.574c2.33 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0c-6.635 0-12 5.365-12 12s5.365 12 12 12c6.926 0 11.52-4.869 11.52-11.726 0-.788-.085-1.39-.189-1.989H12.24z"/>
                      </svg>
                      <span className="text-[10px] font-medium">Pay</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <Link 
              href="/docs" 
              className="text-sm text-muted hover:text-ink transition-colors"
            >
              Docs
            </Link>

            <a
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-hairline px-3 py-1.5 text-sm text-muted transition-colors hover:bg-hairline/50 hover:text-ink"
            >
              <Download className="h-4 w-4" />
              Install Extension
            </a>
            
            {/* Launch App Button with Popover */}
            <div className="relative group">
              <Link 
                href="/wizard" 
                className="text-sm px-4 py-2 border border-hairline rounded hover:border-ink hover:bg-ink hover:text-paper transition-all duration-300 block"
              >
                Launch App
              </Link>
              
              {/* Hover Popover */}
              <div className="absolute top-full right-0 mt-3 w-80 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 pointer-events-none z-50">
                <div className="bg-[#111] border border-hairline rounded-lg p-4 shadow-xl">
                  <div className="absolute -top-2 right-6 w-3 h-3 bg-[#111] border-l border-t border-hairline rotate-45" />
                  <p className="text-xs text-ink font-medium mb-2">Privacy-First Token Deployment</p>
                  <p className="text-xs text-muted leading-relaxed mb-3">
                    Fund deployer wallets through zero-knowledge shielded transfers. Launch tokens on Pump.fun with no on-chain link to your source wallet.
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-muted">
                    <span className="px-1.5 py-0.5 bg-ink/10 rounded">ZK Proofs</span>
                    <span className="px-1.5 py-0.5 bg-ink/10 rounded">No Trace</span>
                    <span className="px-1.5 py-0.5 bg-ink/10 rounded">Pump.fun</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Mobile Navigation */}
          <div className="flex md:hidden items-center gap-2">
            {/* Mobile Wallet Button */}
            <button
              onClick={() => setWalletOpen(true)}
              className="p-2 border border-hairline rounded-lg hover:bg-hairline/50 transition-colors"
            >
              <Wallet className="w-5 h-5" />
            </button>
            
            {/* Hamburger Menu */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 border border-hairline rounded-lg hover:bg-hairline/50 transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        
        {/* Mobile Menu Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t border-hairline bg-paper/95 backdrop-blur-sm overflow-hidden"
            >
              <div className="px-4 py-4 space-y-3">
                {/* Wallet Info */}
                <button
                  onClick={() => {
                    setWalletOpen(true);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-hairline hover:bg-hairline/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <Wallet className="w-5 h-5" />
                    <div className="text-left">
                      <p className="text-sm font-medium">Specter Wallet</p>
                      <p className="text-xs text-muted">NO-KYC Virtual Cards</p>
                    </div>
                  </div>
                  {status === 'unlocked' && (
                    <span className="font-mono text-xs text-muted">{solBalance.toFixed(2)} SOL</span>
                  )}
                </button>
                
                {/* Docs Link */}
                <Link
                  href="/docs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block p-3 rounded-lg border border-hairline hover:bg-hairline/50 transition-colors"
                >
                  <p className="text-sm font-medium">Documentation</p>
                  <p className="text-xs text-muted">Learn how Specter works</p>
                </Link>

                <a
                  href={CHROME_WEB_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block rounded-lg border border-hairline p-3 hover:bg-hairline/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-hairline bg-hairline/20">
                      <Download className="h-5 w-5 text-muted" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Install Extension</p>
                      <p className="text-xs text-muted">Get Specter from the Chrome Web Store</p>
                    </div>
                  </div>
                </a>
                
                {/* Launch App */}
                <Link
                  href="/wizard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block p-3 rounded-lg bg-ink text-paper hover:bg-muted transition-colors"
                >
                  <p className="text-sm font-medium">Launch App</p>
                  <p className="text-xs opacity-70">Deploy tokens with zero trace</p>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Hero Section */}
      <motion.section 
        className="relative min-h-screen flex items-center justify-center pt-16"
        style={{ opacity: heroOpacity, scale: heroScale }}
      >
        <GradientOrb />
        <GhostWriting />
        <div className="relative z-10 max-w-3xl mx-auto px-6 text-center">
          <motion.h1 
            className="font-display text-5xl md:text-7xl tracking-tight mb-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            Earn, spend, deploy.<br />Leave no trace.
          </motion.h1>

          <motion.p 
            className="text-muted text-lg md:text-xl leading-relaxed max-w-2xl mx-auto mb-8"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            Specter is a privacy-first toolkit for Solana.
            Launch tokens on Pump.fun without exposing your wallet.
            Spend SOL with instant NO-KYC cards via Apple&nbsp;Pay.
            Share funds through untraceable claim links.
          </motion.p>

          <motion.div 
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <Link
              href="/wizard"
              className="w-full sm:w-auto px-8 py-3 bg-ink text-paper font-medium rounded hover:bg-muted transition-colors"
            >
              Enter Specter
            </Link>
            <Link
              href="/docs"
              className="w-full sm:w-auto px-8 py-3 border border-hairline rounded hover:border-ink transition-colors text-muted hover:text-ink"
            >
              Read the Docs
            </Link>
          </motion.div>

          <motion.div 
            className="mt-16 text-muted text-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.8 }}
          >
            <p className="font-mono">
              No KYC. No mixers. No identity exposure.
            </p>
            <p className="mt-1">Just cryptography and instant cards.</p>
          </motion.div>
        </div>

        {/* Scroll indicator */}
        <motion.div 
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-6 h-10 rounded-full border border-hairline flex items-start justify-center p-2">
            <div className="w-1 h-2 bg-muted rounded-full" />
          </div>
        </motion.div>
      </motion.section>

      {/* Problem Section */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <FadeIn>
            <h2 className="font-display text-3xl md:text-4xl mb-8 text-center">
              The Problem
            </h2>
          </FadeIn>

          <FadeIn delay={0.1}>
            <p className="text-xl text-center text-muted mb-12">
              On Solana, every action is public.
            </p>
          </FadeIn>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-12">
            {['Your funding wallet', 'Your deployer', 'Your trades', 'Your timing', 'Your off-ramps', 'Your real identity'].map((item, i) => (
              <FadeIn key={item} delay={0.1 + i * 0.08}>
                <div className="p-4 border border-hairline rounded text-center">
                  <p className="font-mono text-sm text-muted">{item}</p>
                </div>
              </FadeIn>
            ))}
          </div>

          <FadeIn delay={0.3}>
            <div className="p-6 border border-hairline rounded-lg bg-hairline/20 space-y-4">
              <p className="text-center text-muted leading-relaxed">
                One successful launch turns your wallet into a permanent target—
                <span className="text-ink"> scraped, tracked, and front-run forever.</span>
              </p>
              <p className="text-center text-muted leading-relaxed">
                Want to spend your earnings? Every exchange and card provider
                demands KYC—<span className="text-ink">linking your on-chain identity to your real name.</span>
              </p>
              <p className="text-center mt-2 font-display text-lg">
                Transparency became surveillance. Off-ramps became identity traps.
              </p>
            </div>
          </FadeIn>
        </div>
      </section>

      <Divider />

      {/* Solution Section */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <FadeIn>
            <h2 className="font-display text-3xl md:text-4xl mb-8 text-center">
              The Solution
            </h2>
          </FadeIn>

          <FadeIn delay={0.1}>
            <p className="text-xl text-center mb-8">
              Specter introduces native, zero-knowledge privacy<br />
              to every stage of your Solana workflow.
            </p>
          </FadeIn>

          <FadeIn delay={0.2}>
            <p className="text-muted text-center leading-relaxed mb-12">
              Deploy tokens through shielded wallets. Spend earnings with instant
              NO-KYC cards. Share SOL through untraceable claim links.
              All powered by ZK proofs that break transaction graphs at the protocol level.
            </p>
          </FadeIn>

          <FadeIn delay={0.3}>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="p-6 border border-hairline rounded-lg">
                <p className="text-muted text-sm mb-2">To the chain</p>
                <p className="font-display text-lg">Everything looks normal.</p>
              </div>
              <div className="p-6 border border-hairline rounded-lg">
                <p className="text-muted text-sm mb-2">To observers</p>
                <p className="font-display text-lg">Nothing connects.</p>
              </div>
              <div className="p-6 border border-hairline rounded-lg">
                <p className="text-muted text-sm mb-2">To KYC gatekeepers</p>
                <p className="font-display text-lg">You don&apos;t exist.</p>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>

      <Divider />

      {/* How It Works Section */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn>
            <h2 className="font-display text-3xl md:text-4xl mb-4 text-center">
              How It Works
            </h2>
            <p className="text-muted text-center mb-16">Three pillars, one privacy layer</p>
          </FadeIn>

          <div className="grid md:grid-cols-3 gap-8 md:gap-12">
            {/* Deploy Flow */}
            <FadeIn delay={0.1}>
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full border border-hairline flex items-center justify-center">
                    <Zap className="w-4 h-4 text-muted" />
                  </div>
                  <h3 className="font-display text-xl">Deploy</h3>
                </div>
                <div className="space-y-5">
                  <StepCard number={1} title="Shield SOL" description="Funds enter a ZK-shielded pool, breaking the link to your source wallet." />
                  <StepCard number={2} title="Fresh deployer" description="An ephemeral, untraceable wallet is generated in your browser." />
                  <StepCard number={3} title="Unshield privately" description="ZK proofs verify ownership without revealing the source." />
                  <StepCard number={4} title="Launch on Pump.fun" description="Deploy your token with no visible funding path back to you." />
                </div>
                <div className="p-4 border border-hairline rounded-lg">
                  <p className="text-muted text-xs leading-relaxed text-center">
                    Your main wallet never touches the deployer. <span className="text-ink">Your launch stays yours.</span>
                  </p>
                </div>
              </div>
            </FadeIn>

            {/* Spend Flow */}
            <FadeIn delay={0.2}>
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full border border-hairline flex items-center justify-center">
                    <CreditCard className="w-4 h-4 text-muted" />
                  </div>
                  <h3 className="font-display text-xl">Spend</h3>
                </div>
                <div className="space-y-5">
                  <StepCard number={1} title="Top up from Specter" description="Move SOL from your shielded balance into the card module—no KYC, no exchange." />
                  <StepCard number={2} title="Instant virtual card" description="Issue a Visa or Mastercard in seconds. No identity verification required." />
                  <StepCard number={3} title="Add to Apple Pay" description="Load your card into Apple Pay or Google Pay with one tap." />
                  <StepCard number={4} title="Tap to pay anywhere" description="Spend at any merchant that accepts cards. Zero link to your on-chain wallet." />
                </div>
                <div className="p-4 border border-hairline rounded-lg">
                  <p className="text-muted text-xs leading-relaxed text-center">
                    Earn on Solana, keep privacy, <span className="text-ink">tap-to-pay like a normal human.</span>
                  </p>
                </div>
              </div>
            </FadeIn>

            {/* Share Flow */}
            <FadeIn delay={0.3}>
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-full border border-hairline flex items-center justify-center">
                    <Send className="w-4 h-4 text-muted" />
                  </div>
                  <h3 className="font-display text-xl">Share</h3>
                </div>
                <div className="space-y-5">
                  <StepCard number={1} title="Create a claim link" description="Fund a shareable link with SOL from Specter Wallet." />
                  <StepCard number={2} title="Send to anyone" description="Share the link on X, Telegram, or DM. No wallet address needed." />
                  <StepCard number={3} title="Recipient claims" description="They open the link and receive SOL—no prior wallet setup required." />
                  <StepCard number={4} title="Auto-shield" description="Claimed funds are automatically deposited into the privacy pool." />
                </div>
                <div className="p-4 border border-hairline rounded-lg">
                  <p className="text-muted text-xs leading-relaxed text-center">
                    Viral onboarding with <span className="text-ink">built-in privacy from day one.</span>
                  </p>
                </div>
              </div>
            </FadeIn>
          </div>
        </div>
      </section>

      <Divider />

      {/* Features Section */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <FadeIn>
            <h2 className="font-display text-3xl md:text-4xl mb-4 text-center">
              What Makes Specter Different
            </h2>
            <p className="text-muted text-center mb-12">
              Built for the trenches
            </p>
          </FadeIn>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={CreditCard}
              title="Instant NO-KYC Cards"
              description="Issue virtual Visa & Mastercard debit cards in seconds. No identity verification, no exchange account, no paper trail."
              delay={0.1}
            />
            <FeatureCard
              icon={Smartphone}
              title="Apple Pay & Google Pay"
              description="Add your Specter card to Apple Pay or Google Pay and tap to spend SOL earnings at any merchant, anywhere."
              delay={0.15}
            />
            <FeatureCard
              icon={PumpFunIcon}
              title="Pump.fun-Native Launches"
              description="Built specifically for Solana's creator economy. Deploy tokens with no visible link between your main wallet and the deployer."
              delay={0.2}
            />
            <FeatureCard
              icon={Shield}
              title="Zero-Knowledge Execution"
              description="Uses cryptographic proofs to hide ownership, amounts, and flow—not heuristics or mixers."
              delay={0.25}
            />
            <FeatureCard
              icon={Send}
              title="Claim Links"
              description="Share SOL with anyone through untraceable links. Recipients claim without a wallet—funds auto-shield on arrival."
              delay={0.3}
            />
            <FeatureCard
              icon={ArrowRightLeft}
              title="Shielded Top-Ups"
              description="Fund your card directly from your shielded balance. The spending path is disconnected from your on-chain identity."
              delay={0.35}
            />
            <FeatureCard
              icon={ChromeIcon}
              title="Specter Wallet Extension"
              description="A Chrome extension with built-in privacy. Manage cards, claims, and shielded balances without leaving your browser."
              delay={0.4}
            />
            <FeatureCard
              icon={Lock}
              title="No Trust Assumptions"
              description="No admin keys. No custody. No permissions. Client-side secrets—your keys and proofs never leave your browser."
              delay={0.45}
            />
            <FeatureCard
              icon={Gauge}
              title="Solana Speed"
              description="Full privacy without sacrificing 400ms blocks. Shield, spend, and deploy at the speed of Solana."
              delay={0.5}
            />
          </div>
        </div>
      </section>

      <Divider />

      {/* Who It's For Section */}
      <section className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <FadeIn>
            <h2 className="font-display text-3xl md:text-4xl mb-12 text-center">
              Who It&apos;s For
            </h2>
          </FadeIn>

          <div className="grid md:grid-cols-2 gap-4">
            {[
              'Token creators launching on Pump.fun',
              'Builders who don\'t want their roadmap public',
              'Traders protecting strategy and capital',
              'Anyone who wants to spend SOL without KYC',
              'Earners who need a private off-ramp to fiat',
              'Anyone tired of turning wallets into identities',
            ].map((item, i) => (
              <FadeIn key={i} delay={i * 0.08}>
                <div className="p-4 border border-hairline rounded flex items-center gap-3">
                  <div className="w-1.5 h-1.5 rounded-full bg-muted" />
                  <p className="text-sm">{item}</p>
                </div>
              </FadeIn>
            ))}
          </div>

          <FadeIn delay={0.5}>
            <p className="text-center mt-12 text-muted">
              If you earn on Solana and want to keep it private, <span className="text-ink">Specter is for you.</span>
            </p>
          </FadeIn>
        </div>
      </section>

      <Divider />

      {/* Philosophy Section */}
      <section className="py-24 px-6">
        <div className="max-w-2xl mx-auto text-center">
          <FadeIn>
            <h2 className="font-display text-3xl md:text-4xl mb-8">
              Philosophy
            </h2>
          </FadeIn>

          <FadeIn delay={0.1}>
            <p className="text-xl leading-relaxed mb-6">
              Privacy isn&apos;t about hiding wrongdoing.<br />
              <span className="text-muted">It&apos;s about owning your intent.</span>
            </p>
          </FadeIn>

          <FadeIn delay={0.2}>
            <p className="text-muted leading-relaxed">
              Specter treats privacy the way HTTPS treated the web:<br />
              <span className="text-ink">invisible, default, and non-negotiable.</span>
            </p>
          </FadeIn>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 border-t border-hairline">
        <div className="max-w-2xl mx-auto text-center">
          <FadeIn>
            <SpecterLogo size={140} className="mx-auto mb-10 opacity-90" />
          </FadeIn>

          <FadeIn delay={0.1}>
            <h2 className="font-display text-4xl md:text-5xl mb-4">
              Launch, spend, share—like a ghost.
            </h2>
            <p className="text-lg text-muted mb-12 max-w-xl mx-auto leading-relaxed">
              Deploy tokens. Tap to pay with instant cards. Share SOL through untraceable links. All without exposing your identity.
            </p>
          </FadeIn>

          <FadeIn delay={0.2}>
            <Link
              href="/wizard"
              className="inline-flex items-center px-8 py-3 bg-ink text-paper font-medium rounded hover:bg-muted transition-colors"
            >
              Enter Specter
            </Link>
          </FadeIn>
        </div>
      </section>

      <section className="px-6 pb-20">
        <div className="max-w-5xl mx-auto rounded-2xl border border-hairline bg-hairline/20 px-6 py-8 md:px-8">
          <FadeIn>
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.28em] text-muted mb-3">
                  Audit Archive
                </p>
                <h3 className="font-display text-2xl md:text-3xl text-ink">
                  Underlying Privacy Cash rail has public third-party audits.
                </h3>
              </div>

              <a
                href={PRIVACY_CASH_AUDITS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-muted hover:text-ink transition-colors"
              >
                View full archive
              </a>
            </div>
          </FadeIn>

          <FadeIn delay={0.08}>
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">
              Specter integrates Privacy Cash for shielded flows. Public reports currently posted
              by the Privacy Cash team include the following audits.
            </p>
          </FadeIn>

          <div className="mt-8 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {PRIVACY_CASH_AUDITS.map((audit, index) => (
              <FadeIn key={audit.firm} delay={0.12 + index * 0.05}>
                <a
                  href={audit.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-xl border border-hairline bg-paper/70 px-4 py-4 transition-colors hover:border-muted"
                >
                  <p className="text-xs uppercase tracking-[0.22em] text-muted">
                    {audit.date}
                  </p>
                  <div className="mt-3 flex items-baseline justify-between gap-3">
                    <p className="font-display text-xl text-ink">
                      {audit.firm}
                    </p>
                    <span className="text-xs text-muted">
                      {audit.scope}
                    </span>
                  </div>
                </a>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-hairline py-12 px-6">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <SpecterLogo size={24} className="opacity-60" />
            <span className="font-display text-sm">Specter</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-muted">
            <Link href="/docs" className="hover:text-ink transition-colors">
              Docs
            </Link>
            <Link href="/wizard" className="hover:text-ink transition-colors">
              App
            </Link>
            <Link href="/privacy" className="hover:text-ink transition-colors">
              Privacy
            </Link>
            <a
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 hover:text-ink transition-colors"
            >
              <Download className="h-4 w-4" />
              Chrome Extension
            </a>
            <a 
              href="https://x.com/specteronsol" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hover:text-ink transition-colors"
            >
              X
            </a>
          </div>

          <p className="text-xs text-muted font-mono">
            Private by default
          </p>
        </div>
      </footer>

      {/* Web Wallet Drawer */}
      <WalletDrawer isOpen={walletOpen} onClose={() => setWalletOpen(false)} />
    </main>
  );
}
