# Chrome Web Store Submission Guide

## Pre-Submission Checklist

- [ ] Developer account registered ($5 fee paid)
- [ ] Privacy policy hosted at public URL
- [ ] All icons created (16, 32, 48, 128 px)
- [ ] At least 1 screenshot (1280x800 or 640x400)
- [ ] Extension tested thoroughly
- [ ] Build the extension: `pnpm build`

---

## Step-by-Step Publishing

### 1. Build Production Package

```bash
cd specter-wallet-extension
pnpm install
pnpm build
# Creates dist/ folder with all files
```

### 2. Create ZIP Package

```bash
cd dist
zip -r ../specter-wallet-v1.0.0.zip .
```

### 3. Go to Developer Dashboard

Open: https://chrome.google.com/webstore/devconsole

### 4. Click "New Item"

Upload the ZIP file created in step 2.

### 5. Fill Store Listing

#### Package Tab
- Upload the ZIP file

#### Store Listing Tab
- **Language**: English
- **Extension Name**: Specter Wallet
- **Summary**: Privacy-first Solana wallet with automatic transaction shielding. Send, receive, and claim SOL with enhanced privacy.
- **Description**: (Use content from STORE_LISTING.md)
- **Category**: Productivity
- **Extension Icon**: Upload 128x128 PNG
- **Screenshots**: Upload 1-5 screenshots

#### Privacy Tab (CRITICAL FOR COMPLIANCE)

**Single Purpose Description:**
```
This extension provides a cryptocurrency wallet for the Solana blockchain, enabling users to securely store, send, receive, and shield SOL tokens with enhanced privacy features.
```

**Permission Justifications:**

| Permission | Justification |
|------------|---------------|
| storage | Required to store the user's encrypted wallet data locally on their device. No data is transmitted externally. |
| activeTab (optional) | Used only when the user explicitly connects to a dApp. Allows the wallet to interact with web3 applications. |
| host_permissions (Solana RPCs) | Required to communicate with the Solana blockchain to fetch balances and broadcast transactions the user initiates. |
| content_scripts (all_urls) | Required to inject the wallet provider (window.specter) so dApps can detect and interact with the wallet when user approves. This is standard for all browser-based crypto wallets. |

**Data Usage:**
- "I do not sell user data to third parties"
- "I do not use or transfer user data for purposes unrelated to the item's core functionality"
- "I do not use or transfer user data for creditworthiness or lending purposes"

**Privacy Policy URL:**
Host PRIVACY_POLICY.md at a public URL (e.g., GitHub Pages, your website)

### 6. Distribution Tab

- **Visibility**: Public
- **Distribution**: All regions (or select specific)
- **Publish automatically after review**: Yes

### 7. Submit for Review

Click "Submit for Review"

---

## Review Timeline

- **Initial Review**: 1-3 business days (can take longer for wallets)
- **Crypto/Finance Extensions**: May require additional scrutiny (5-14 days)
- **Rejection**: You'll receive feedback and can resubmit

---

## Common Rejection Reasons & Solutions

### 1. "Broad host permissions"
**Issue**: Using `<all_urls>` in content_scripts
**Solution**: This is required for wallet provider injection. In your justification, explain:
> "Content scripts run on all URLs to inject the wallet provider (window.specter), which is the standard pattern for browser-based cryptocurrency wallets. This allows dApps to detect and connect to the wallet. The script only responds to user-initiated connection requests and does not collect browsing data."

### 2. "Missing or inadequate privacy policy"
**Solution**: Host PRIVACY_POLICY.md at a public URL and link it in the submission.

### 3. "Remote code execution"
**Issue**: Loading scripts from external sources
**Solution**: Your extension doesn't do this (all code is bundled). Ensure no `eval()` or dynamic script loading.

### 4. "Unclear single purpose"
**Solution**: Use the exact single purpose description provided above.

### 5. "Cryptocurrency deceptive behavior"
**Issue**: Google is strict about crypto extensions
**Solution**: 
- Be transparent about all functionality
- Don't claim features you don't have
- Clearly state it's non-custodial
- Provide security information

---

## Compliance Best Practices

### DO:
✅ Clearly explain what data you access and why
✅ Request minimum necessary permissions
✅ Use optional_permissions for non-essential features
✅ Provide detailed permission justifications
✅ Host a comprehensive privacy policy
✅ Be transparent about blockchain interactions
✅ Keep your extension focused on one purpose

### DON'T:
❌ Collect more data than needed
❌ Use remote code execution
❌ Request permissions you don't use
❌ Make misleading claims
❌ Copy other wallets' branding
❌ Use obfuscated code (review may fail)

---

## Post-Publication

### Monitor Reviews
- Respond to user feedback promptly
- Fix reported bugs quickly
- Update store listing as needed

### Updates
- Increment version in manifest.json
- Rebuild and zip
- Upload new version in Developer Dashboard
- Write changelog

### Metrics
- Track installs, uninstalls, ratings
- Monitor for policy violation warnings

---

## Support Resources

- [Chrome Web Store Developer Documentation](https://developer.chrome.com/docs/webstore/)
- [Extension Review FAQ](https://developer.chrome.com/docs/webstore/review-process/)
- [Program Policies](https://developer.chrome.com/docs/webstore/program-policies/)
- [Cryptocurrency Extensions Policy](https://developer.chrome.com/docs/webstore/program-policies/financial/)

---

## Quick Commands

```bash
# Full build and package
cd specter-wallet-extension
pnpm install
pnpm build
cd dist && zip -r ../specter-wallet-v1.0.0.zip . && cd ..

# Version bump (update manifest.json version, then rebuild)
```
