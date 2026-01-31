# Specter Wallet Integration

This document describes the Specter Wallet integration added to the Specter app.

## Overview

Specter Wallet is a privacy-first Solana browser wallet that:
- Uses `window.specter` provider (does NOT clobber `window.solana`)
- Supports claim-based viral onboarding
- Auto-shields claimed funds for privacy

## Components Added

### 1. Extension Package (`/specter-wallet-extension`)

Standalone Chrome extension with:
- `src/background/index.ts` - Service worker for vault operations
- `src/content/index.ts` - Content script for provider injection
- `src/inpage.ts` - Provider implementation (`window.specter`)
- `src/popup/*` - React popup UI with claim creation

**Build:**
```bash
cd specter-wallet-extension
pnpm install
pnpm build
# Load dist/ folder in Chrome as unpacked extension
```

### 2. Wallet Adapter

`src/lib/wallet-adapters/SpecterInjectedWalletAdapter.ts`

Custom wallet adapter that:
- Detects `window.specter` (or falls back to `window.solomon`)
- Implements standard wallet adapter interface
- Works alongside Phantom, Solflare, etc.

### 3. Prisma Schema (Specter Schema)

`prisma/schema.prisma`

All tables live under the `specter` Postgres schema:
- `Claim` - Stores claim records
- `ClaimVerification` - OAuth/verification sessions

**Setup:**
```bash
# Add DATABASE_URL to .env
pnpm db:migrate
```

### 4. Claim API Routes

- `POST /api/claim/create` - Create new claim
- `GET /api/claim/[id]` - Get claim (public, no auth needed)
- `POST /api/claim/[id]/fund` - Record funding transaction
- `POST /api/claim/[id]/verify` - Start X verification
- `POST /api/claim/[id]/finalize` - Complete claim (requires Specter Wallet)
- `POST /api/claim/[id]/shield` - Record shield transaction

### 5. Claim UX Page

`app/claim/[id]/page.tsx`

Claim flow:
1. User views claim details (no login required)
2. CTA to claim with Specter Wallet
3. If not installed → install prompt
4. Connect Specter Wallet
5. Sign verification message
6. Claim finalized → auto-shield triggered

### 6. Auto-Shield Feature

`src/features/claim/auto-shield.ts`

After claim finalization:
- Automatically shields funds to Privacy Cash pool
- Leaves small buffer (~0.002 SOL) for future fees
- Records shield transaction signature

## Environment Variables

```env
# Database (Supabase)
# IMPORTANT: Do NOT include ?schema=specter in DATABASE_URL when using connection pooler (port 6543)
# The schema is already specified via @@schema("specter") in Prisma models
DATABASE_URL="postgresql://postgres:password@db.xxx.supabase.co:6543/postgres"
# Direct connection for migrations (port 5432) - can include schema param
DIRECT_URL="postgresql://postgres:password@db.xxx.supabase.co:5432/postgres"

# App URL
NEXT_PUBLIC_BASE_URL="https://bigspecter.vercel.app"

# Twitter OAuth (for X verification)
TWITTER_CLIENT_ID="your-client-id"
TWITTER_CLIENT_SECRET="your-secret"
```

### Common Database Issues

1. **"unsupported startup parameter: search_path"**
   - Remove `?schema=specter` from `DATABASE_URL` (pooled connection uses PgBouncer which doesn't support this)
   - The `@@schema("specter")` in Prisma already qualifies table names

2. **"relation does not exist"**
   - Run `npx prisma db push` to sync schema

## Testing

### Extension
1. Build: `cd specter-wallet-extension && pnpm build`
2. Load unpacked in Chrome: `chrome://extensions` → Load unpacked → select `dist/`
3. Click extension icon to open popup

### Claim Flow
1. Create claim via extension or API
2. Share claim URL: `https://bigspecter.vercel.app/claim/{id}`
3. Recipient opens link, installs Specter, claims funds
4. Funds auto-shielded to privacy pool

## Constraints Met

✅ `window.specter` provider (not `window.solana`)
✅ Manifest V3 compliant
✅ No permanent X handle → address mappings
✅ Claims require Specter Wallet to finalize
✅ Claim viewing is public (no wallet/login)
✅ All DB tables under `specter` schema
✅ Existing Specter flows unchanged
✅ Privacy-first (auto-shield by default)
