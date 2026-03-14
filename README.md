# Specter

LIVE WEB APP: https://bigspecter.vercel.app/

WALLET CHROME EXTENSION: https://chromewebstore.google.com/detail/specter-wallet/mafodfckpfcodcjjiaaedcffkldakjbl (Update 2 Feb)

**Privacy-first Solana toolkit for token launches, viral onboarding, and discreet spending.**

Specter is a Next.js application that enables private token launches on Pump.fun through a guided wizard flow, combined with a browser wallet extension for claim-based viral distribution — plus **NO-KYC debit cards** so you can **spend your Solana earnings discreetly** with **Apple Pay and Google Pay straight out of Specter Wallet**.

## Features

### NO-KYC Debit Cards + Apple Pay / Google Pay

Spend on-chain profits in the real world without tying your identity to your main wallet:

- **NO-KYC virtual + physical debit cards** (privacy-preserving issuance)
- **Apple Pay + Google Pay** support **directly from Specter Wallet**
- **Fast top-ups** from your Specter balance (including shielded funds)
- **Discreet spending** designed to minimize correlation with your primary Solana wallet graph

> Goal: earn on Solana, keep privacy, and still tap-to-pay like a normal human.

### Token Launch Wizard

A step-by-step wizard that breaks the on-chain link between your main wallet and newly launched tokens:

1. **Connect** — Connect any Solana wallet (Phantom, Solflare, etc.)
2. **Quote** — Check balance and get a quote for shielding fees
3. **Shield** — Deposit SOL into the Privacy Cash pool
4. **Deployer** — Generate a fresh ephemeral deployer wallet
5. **Unshield** — Withdraw funds to the deployer (unlinkable to your main wallet)
6. **Token TX** — Build and configure your Pump.fun token launch
7. **Submit** — Submit the transaction via Jito bundles for MEV protection
8. **Receipt** — View transaction details and token links

### Specter Wallet Extension

A Chrome extension (`/specter-wallet-extension`) that provides:

- Privacy-first Solana wallet using `window.specter` provider
- Claim-based viral onboarding — send SOL to anyone via shareable links
- Auto-shield: claimed funds are automatically deposited into the privacy pool
- **Spend module**: manage card balance and one-tap top-ups from Specter Wallet
- Does not interfere with existing wallets (`window.solana` untouched)

### Claim System

- Create claims from the extension or API
- Share claim links: `https://app.specter.so/claim/{id}`
- Recipients can claim without prior wallet setup
- X (Twitter) verification for claim eligibility
- Auto-shield post-claim for immediate privacy

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS
- **Database**: PostgreSQL via Prisma (Supabase)
- **Wallet**: Solana Wallet Adapter + custom Specter adapter
- **Privacy**: Privacy Cash pool integration
- **MEV Protection**: Jito bundles
- **Extension**: Vite + React (Manifest V3)
- **Payments**: Card issuance + Apple Pay / Google Pay rails (provider integration)

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- PostgreSQL database (Supabase recommended)

### Installation

```bash
pnpm install
```

### Environment Variables

Create a `.env` file:

```env
# Database
DATABASE_URL="postgresql://postgres:password@db.xxx.supabase.co:6543/postgres"
DIRECT_URL="postgresql://postgres:password@db.xxx.supabase.co:5432/postgres"

# App
NEXT_PUBLIC_BASE_URL="https://your-app.vercel.app"

# Starpay (server-side only)
STARPAY_API_KEY="your-starpay-api-key"

# Twitter OAuth (for claim verification)
TWITTER_CLIENT_ID="your-client-id"
TWITTER_CLIENT_SECRET="your-secret"

# Payments / Cards (provider integration)
# CARD_PROVIDER_API_KEY="..."
# CARD_PROVIDER_WEBHOOK_SECRET="..."
```

### Database Setup

```bash
pnpm db:migrate
```

### Development

```bash
pnpm dev
```

### Building the Extension

```bash
cd specter-wallet-extension
pnpm install
pnpm build
# Load dist/ folder in Chrome as unpacked extension
```

## Project Structure

```
├── app/                    # Next.js app router
│   ├── api/claim/          # Claim API routes
│   ├── claim/              # Claim redemption pages
│   └── privacy/            # Privacy policy
├── src/
│   ├── components/
│   │   ├── wallet/         # Web wallet UI components
│   │   └── wizard/         # Token launch wizard steps
│   ├── core/mocat/         # Privacy engine & wizard state machine
│   ├── features/claim/     # Claim logic & auto-shield
│   └── lib/
│       ├── wallet/         # Wallet crypto & vault
│       └── wallet-adapters/# Custom Specter wallet adapter
├── specter-wallet-extension/  # Chrome extension
│   ├── src/
│   │   ├── background/     # Service worker
│   │   ├── content/        # Content script
│   │   ├── popup/          # Extension popup UI
│   │   └── core/           # Crypto & Solana utilities
│   └── public/             # Extension manifest & icons
└── prisma/                 # Database schema
```

## API Routes

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/claim/create` | POST | Create a new claim |
| `/api/claim/[id]` | GET | Get claim details (public) |
| `/api/claim/[id]/fund` | POST | Record funding transaction |
| `/api/claim/[id]/verify` | POST | Start X verification |
| `/api/claim/[id]/finalize` | POST | Complete claim (requires Specter Wallet) |
| `/api/claim/[id]/shield` | POST | Record shield transaction |

## Privacy Guarantees

- **No wallet linking**: Shield/unshield flow breaks on-chain connection
- **No permanent mappings**: X handles are not stored with wallet addresses
- **Auto-shield by default**: Claimed funds immediately enter privacy pool
- **Ephemeral deployers**: Token launch wallets are generated fresh each time
- **Discreet spending layer**: card usage is designed to minimize correlation with your main on-chain identity

## License

Proprietary
