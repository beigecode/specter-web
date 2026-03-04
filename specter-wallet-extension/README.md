# Specter Wallet Extension

Privacy-first Solana browser wallet. Shield your transactions, claim tokens privately.

## Features

- 🔒 **Privacy-First**: Automatic shielding of claimed funds
- 👻 **Specter Provider**: `window.specter` - doesn't conflict with other wallets
- 🎁 **Claim Links**: Create shareable claim links for viral onboarding
- 🔑 **Secure Vault**: AES-GCM encrypted seed storage

## Development

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm

### Install Dependencies

```bash
pnpm install
```

### Build

```bash
pnpm build
```

This outputs to `dist/`:
- `popup.html` + `popup.js` - Wallet popup UI
- `background.js` - Service worker
- `content.js` - Content script (injects provider)
- `inpage.js` - Provider injection (`window.specter`)
- `manifest.json` - Chrome extension manifest (MV3)

### Development Mode

```bash
pnpm dev
```

Watches for changes and rebuilds automatically.

### Configuring The Claim Service URL

The extension can target a custom claim service URL at build time.

Create `specter-wallet-extension/.env.local`:

```env
VITE_CLAIM_BASE_URL="https://bigspecter.vercel.app/claim"
```

Then rebuild the extension with `pnpm build`.

### Load Extension in Chrome

1. Build the extension: `pnpm build`
2. Open Chrome → `chrome://extensions`
3. Enable "Developer mode" (top right)
4. Click "Load unpacked"
5. Select the `dist` folder

## Provider API

Specter Wallet injects `window.specter` with the following API:

```typescript
interface SpecterProvider {
  isSpecter: boolean;
  name: string;
  isConnected: boolean;
  publicKey: string | null;
  
  connect(): Promise<{ publicKey: string }>;
  disconnect(): Promise<void>;
  signTransaction(transaction: Transaction): Promise<Transaction>;
  signMessage(message: Uint8Array): Promise<{ signature: Uint8Array }>;
  request(args: { method: string; params?: unknown }): Promise<unknown>;
}
```

### Usage in dApps

```typescript
// Check if Specter is available
if (window.specter) {
  const { publicKey } = await window.specter.connect();
  console.log('Connected:', publicKey);
}
```

## Important Notes

- **Does NOT clobber `window.solana`** - Phantom and other wallets work normally
- Uses `window.specter` exclusively
- Manifest V3 compliant
- Service worker handles all crypto operations

## Claim System

The extension allows users to create claim links:

1. User creates a claim in the extension
2. Claim link is generated (e.g., `https://specter.sh/claim/xyz123`)
3. Recipient opens link, installs Specter Wallet
4. Recipient claims funds → auto-shielded for privacy

## Icons

Add your icon files to `public/icons/`:
- `icon-16.png` (16x16)
- `icon-48.png` (48x48)
- `icon-128.png` (128x128)

## License

MIT
