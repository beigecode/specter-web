# Specter Wallet Privacy Policy

**Last Updated: January 13, 2026**

## Overview

Specter Wallet ("we", "our", or "the extension") is a privacy-focused cryptocurrency wallet browser extension for the Solana blockchain. This privacy policy explains how we handle your data.

## Data Collection

### What We DO NOT Collect
- ❌ Private keys or seed phrases (stored only on your device)
- ❌ Wallet addresses
- ❌ Transaction history
- ❌ Personal information
- ❌ Browsing history
- ❌ Analytics or telemetry data
- ❌ Location data
- ❌ Device identifiers

### What We Store Locally (On Your Device Only)
- ✅ Encrypted wallet vault (password-protected)
- ✅ Your preferences/settings
- ✅ Cached network data for performance

**All data is stored exclusively in your browser's local storage and is never transmitted to our servers.**

## Data Transmission

### Network Requests
The extension only communicates with:
1. **Solana RPC Endpoints** - To fetch balances and submit transactions
   - api.mainnet-beta.solana.com
   - api.devnet.solana.com
   - api.testnet.solana.com
   - Third-party RPC providers (Ankr, Helius) as configured

2. **Claim Service** (optional) - When using claim links
   - bigspecter.vercel.app

### What Is Transmitted
- Transaction data you explicitly sign and broadcast
- Balance queries for your wallet address
- Claim verification data (only when you initiate a claim)

### What Is NOT Transmitted
- Private keys (never leave your device)
- Passwords (never leave your device)
- Seed phrases (never leave your device)
- Browsing activity

## Permissions Justification

| Permission | Purpose |
|------------|---------|
| `storage` | Store your encrypted wallet data locally |
| `activeTab` | Connect to dApps only when you explicitly approve |
| `host_permissions` (RPC URLs) | Communicate with Solana blockchain nodes |

## Security Measures

1. **Encryption**: All sensitive data is encrypted using industry-standard cryptography
2. **No Remote Storage**: We do not operate servers that store your data
3. **Open Source**: Our code is publicly auditable
4. **Manifest V3**: Uses Chrome's latest, most secure extension platform

## Third-Party Services

The extension may interact with:
- Solana blockchain (decentralized network)
- RPC providers for blockchain access
- dApps you choose to connect with

We are not responsible for the privacy practices of these third-party services.

## Children's Privacy

This extension is not intended for use by children under 18. We do not knowingly collect data from minors.

## Changes to This Policy

We may update this privacy policy from time to time. Changes will be reflected in the "Last Updated" date above.

## Contact

For privacy-related inquiries:
- Email: info@spectersolana.com

## Your Rights

Since we don't collect personal data, there is nothing to request access to or delete. Your wallet data is entirely under your control on your local device. You can delete all data by removing the extension.

---

**Summary**: Specter Wallet is designed with privacy as a core principle. We don't collect, store, or transmit your personal data. Your keys and wallet data stay on your device.
