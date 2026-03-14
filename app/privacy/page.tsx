'use client';

import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Shield, Lock, Eye, Server, Key, Smartphone, FileText, Download } from 'lucide-react';

const CHROME_WEB_STORE_URL = 'https://chromewebstore.google.com/detail/specter-wallet/mafodfckpfcodcjjiaaedcffkldakjbl';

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

function Section({ 
  icon: Icon, 
  title, 
  children 
}: { 
  icon: React.ElementType; 
  title: string; 
  children: React.ReactNode;
}) {
  return (
    <div className="mb-12">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full border border-hairline flex items-center justify-center">
          <Icon className="w-5 h-5 text-muted" />
        </div>
        <h2 className="font-display text-xl">{title}</h2>
      </div>
      <div className="pl-[52px]">
        {children}
      </div>
    </div>
  );
}

function DataItem({ collected, text }: { collected: boolean; text: string }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <span className={collected ? "text-ink" : "text-muted"}>
        {collected ? "✓" : "✗"}
      </span>
      <span className={collected ? "text-ink" : "text-muted"}>
        {text}
      </span>
    </div>
  );
}

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-paper text-ink">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-hairline bg-paper/80 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <SpecterLogo size={48} className="h-12 w-12 opacity-85 group-hover:opacity-100 transition-opacity sm:h-14 sm:w-14" />
            <span className="font-display text-lg tracking-wide">Specter</span>
          </Link>
          <div className="flex items-center gap-3">
            <a
              href={CHROME_WEB_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-hairline px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm text-muted transition-colors hover:bg-hairline/50 hover:text-ink"
            >
              <Download className="h-4 w-4" />
              Install
            </a>
            <Link 
              href="/"
              className="flex items-center gap-2 text-xs sm:text-sm text-muted hover:text-ink transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Link>
          </div>
        </div>
      </nav>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-6 pt-32 pb-24">
        {/* Header */}
        <div className="mb-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 border border-hairline rounded-full text-sm text-muted mb-6">
            <FileText className="w-4 h-4" />
            Legal Document
          </div>
          <h1 className="font-display text-4xl md:text-5xl mb-4">Privacy Policy</h1>
          <p className="text-muted">Last Updated: January 13, 2026</p>
        </div>

        {/* Overview */}
        <Section icon={Shield} title="Overview">
          <p className="text-muted leading-relaxed mb-4">
            Specter ("we", "our", or "the service") is a privacy-focused cryptocurrency platform 
            for the Solana blockchain. This privacy policy explains how we handle your data.
          </p>
          <div className="p-4 border border-hairline rounded-lg bg-hairline/20">
            <p className="text-sm font-mono text-center">
              <span className="text-ink">TL;DR:</span>{' '}
              <span className="text-muted">We don't collect, store, or transmit your personal data.</span>
            </p>
          </div>
        </Section>

        {/* What We Don't Collect */}
        <Section icon={Eye} title="What We DO NOT Collect">
          <div className="grid md:grid-cols-2 gap-x-8 border border-hairline rounded-lg p-4">
            <DataItem collected={false} text="Private keys or seed phrases" />
            <DataItem collected={false} text="Wallet addresses" />
            <DataItem collected={false} text="Transaction history" />
            <DataItem collected={false} text="Personal information" />
            <DataItem collected={false} text="Browsing history" />
            <DataItem collected={false} text="Analytics or telemetry data" />
            <DataItem collected={false} text="Location data" />
            <DataItem collected={false} text="Device identifiers" />
          </div>
        </Section>

        {/* What We Store Locally */}
        <Section icon={Smartphone} title="What We Store Locally (On Your Device Only)">
          <div className="border border-hairline rounded-lg p-4">
            <DataItem collected={true} text="Encrypted wallet vault (password-protected)" />
            <DataItem collected={true} text="Your preferences/settings" />
            <DataItem collected={true} text="Cached network data for performance" />
          </div>
          <p className="text-muted text-sm mt-4 italic">
            All data is stored exclusively in your browser's local storage and is never transmitted to our servers.
          </p>
        </Section>

        {/* Data Transmission */}
        <Section icon={Server} title="Data Transmission">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium uppercase tracking-wider text-muted mb-3">Network Requests</h3>
              <p className="text-muted text-sm mb-3">The service only communicates with:</p>
              <div className="border border-hairline rounded-lg p-4 space-y-2 font-mono text-sm">
                <p className="text-ink">Solana RPC Endpoints</p>
                <p className="text-muted pl-4">• api.mainnet-beta.solana.com</p>
                <p className="text-muted pl-4">• api.devnet.solana.com</p>
                <p className="text-muted pl-4">• api.testnet.solana.com</p>
                <p className="text-muted pl-4">• Third-party RPC providers (Ankr, Helius)</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="border border-hairline rounded-lg p-4">
                <h4 className="text-sm font-medium mb-3 text-ink">What IS Transmitted</h4>
                <ul className="text-sm text-muted space-y-2">
                  <li>• Transactions you explicitly sign</li>
                  <li>• Balance queries for your wallet</li>
                  <li>• Claim verification (when initiated)</li>
                </ul>
              </div>
              <div className="border border-hairline rounded-lg p-4">
                <h4 className="text-sm font-medium mb-3 text-ink">What is NOT Transmitted</h4>
                <ul className="text-sm text-muted space-y-2">
                  <li>• Private keys (never leave device)</li>
                  <li>• Passwords (never leave device)</li>
                  <li>• Seed phrases (never leave device)</li>
                </ul>
              </div>
            </div>
          </div>
        </Section>

        {/* Security Measures */}
        <Section icon={Lock} title="Security Measures">
          <div className="grid md:grid-cols-2 gap-4">
            {[
              { title: 'Encryption', desc: 'All sensitive data uses industry-standard cryptography' },
              { title: 'No Remote Storage', desc: 'We do not operate servers that store your data' },
              { title: 'Open Source', desc: 'Our code is publicly auditable' },
              { title: 'Manifest V3', desc: 'Uses Chrome\'s latest, most secure extension platform' },
            ].map((item, i) => (
              <div key={i} className="p-4 border border-hairline rounded-lg">
                <h4 className="text-sm font-medium mb-1">{item.title}</h4>
                <p className="text-xs text-muted">{item.desc}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* Permissions */}
        <Section icon={Key} title="Permissions Justification">
          <div className="border border-hairline rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-hairline/50">
                <tr>
                  <th className="text-left p-3 font-medium">Permission</th>
                  <th className="text-left p-3 font-medium">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                <tr>
                  <td className="p-3 font-mono text-xs">storage</td>
                  <td className="p-3 text-muted">Store your encrypted wallet data locally</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono text-xs">activeTab</td>
                  <td className="p-3 text-muted">Connect to dApps only when you approve</td>
                </tr>
                <tr>
                  <td className="p-3 font-mono text-xs">host_permissions</td>
                  <td className="p-3 text-muted">Communicate with Solana blockchain nodes</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Section>

        {/* Additional Sections */}
        <div className="space-y-8 border-t border-hairline pt-12">
          <div>
            <h3 className="font-display text-lg mb-3">Third-Party Services</h3>
            <p className="text-muted text-sm leading-relaxed">
              The service may interact with Solana blockchain (decentralized network), 
              RPC providers for blockchain access, and dApps you choose to connect with. 
              We are not responsible for the privacy practices of these third-party services.
            </p>
          </div>

          <div>
            <h3 className="font-display text-lg mb-3">Children's Privacy</h3>
            <p className="text-muted text-sm leading-relaxed">
              This service is not intended for use by children under 18. 
              We do not knowingly collect data from minors.
            </p>
          </div>

          <div>
            <h3 className="font-display text-lg mb-3">Changes to This Policy</h3>
            <p className="text-muted text-sm leading-relaxed">
              We may update this privacy policy from time to time. 
              Changes will be reflected in the "Last Updated" date above.
            </p>
          </div>

          <div>
            <h3 className="font-display text-lg mb-3">Your Rights</h3>
            <p className="text-muted text-sm leading-relaxed">
              Since we don't collect personal data, there is nothing to request access to or delete. 
              Your wallet data is entirely under your control on your local device. 
              You can delete all data by removing the extension or clearing browser storage.
            </p>
          </div>

          <div>
            <h3 className="font-display text-lg mb-3">Contact</h3>
            <p className="text-muted text-sm leading-relaxed mb-4">
              For privacy-related inquiries:
            </p>
            <a 
              href="mailto:info@spectersolana.com" 
              className="text-sm px-4 py-2 border border-hairline rounded hover:border-ink transition-colors inline-block"
            >
              info@spectersolana.com
            </a>
          </div>
        </div>

        {/* Summary Box */}
        <div className="mt-16 p-8 border border-hairline rounded-lg bg-hairline/10 text-center">
          <SpecterLogo size={48} className="mx-auto mb-4 opacity-60" />
          <p className="font-display text-lg mb-2">Summary</p>
          <p className="text-muted text-sm leading-relaxed max-w-lg mx-auto">
            Specter is designed with privacy as a core principle. 
            We don't collect, store, or transmit your personal data. 
            Your keys and wallet data stay on your device.
          </p>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-hairline py-8 px-6">
        <div className="max-w-3xl mx-auto flex flex-col items-center gap-4 md:flex-row md:justify-between">
          <Link href="/" className="flex items-center gap-2">
            <SpecterLogo size={20} className="opacity-60" />
            <span className="font-display text-sm">Specter</span>
          </Link>
          <a
            href={CHROME_WEB_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-ink"
          >
            <Download className="h-4 w-4" />
            Install Chrome Extension
          </a>
          <p className="text-xs text-muted font-mono">
            Private by default
          </p>
        </div>
      </footer>
    </main>
  );
}
