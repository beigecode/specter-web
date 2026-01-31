#!/bin/bash

# Chrome Web Store Package Script
# Run from specter-wallet-extension directory

set -e

VERSION=$(node -p "require('./public/manifest.json').version")
PACKAGE_NAME="specter-wallet-v${VERSION}.zip"

echo "🔨 Building extension..."
pnpm build

echo "📦 Creating package: ${PACKAGE_NAME}"
cd dist
rm -f "../${PACKAGE_NAME}"
zip -r "../${PACKAGE_NAME}" .
cd ..

echo ""
echo "✅ Package created: ${PACKAGE_NAME}"
echo ""
echo "📋 Next steps:"
echo "   1. Go to: https://chrome.google.com/webstore/devconsole"
echo "   2. Click 'New Item' or 'Upload' (for updates)"
echo "   3. Upload: ${PACKAGE_NAME}"
echo "   4. Fill in store listing details"
echo "   5. Submit for review"
echo ""
echo "📄 Files to reference:"
echo "   - STORE_LISTING.md (description content)"
echo "   - PRIVACY_POLICY.md (host at public URL)"
echo "   - CHROME_STORE_SUBMISSION.md (full guide)"
