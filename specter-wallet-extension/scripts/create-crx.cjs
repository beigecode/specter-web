#!/usr/bin/env node
/**
 * Create a .crx file from the built extension
 * Run: node scripts/create-crx.cjs
 */

const ChromeExtension = require('crx');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const KEY_PATH = path.join(ROOT, 'extension.pem');

async function createCrx() {
  // Check if dist folder exists
  if (!fs.existsSync(DIST_DIR)) {
    console.error('❌ dist/ folder not found. Run "pnpm build" first.');
    process.exit(1);
  }

  // Read version from manifest
  const manifest = JSON.parse(
    fs.readFileSync(path.join(DIST_DIR, 'manifest.json'), 'utf8')
  );
  const version = manifest.version;
  const outputName = `specter-wallet-v${version}.crx`;
  const outputPath = path.join(ROOT, outputName);

  console.log('📦 Creating .crx file...');
  console.log(`   Source: ${DIST_DIR}`);
  console.log(`   Output: ${outputName}`);

  // Generate private key if it doesn't exist
  if (!fs.existsSync(KEY_PATH)) {
    console.log('🔑 Generating new private key: extension.pem');
    try {
      execSync(`openssl genrsa -out "${KEY_PATH}" 2048`, { stdio: 'pipe' });
      console.log('   ⚠️  Keep extension.pem safe! You need it for updates.');
    } catch (err) {
      console.error('❌ Failed to generate private key:', err.message);
      process.exit(1);
    }
  } else {
    console.log('🔑 Using existing private key: extension.pem');
  }

  const privateKey = fs.readFileSync(KEY_PATH);

  const crx = new ChromeExtension({
    codebase: `https://github.com/specter-wallet/releases/download/v${version}/${outputName}`,
    privateKey: privateKey,
  });

  try {
    // Load the extension
    await crx.load(DIST_DIR);

    // Pack the extension
    const crxBuffer = await crx.pack();

    // Write the .crx file
    fs.writeFileSync(outputPath, crxBuffer);

    console.log('');
    console.log(`✅ Created: ${outputName}`);
    console.log('');
    console.log('📋 To install:');
    console.log('   1. Open chrome://extensions');
    console.log('   2. Enable "Developer mode"');
    console.log('   3. Drag & drop the .crx file onto the page');
    console.log('');
    console.log('⚠️  Note: Chrome may block .crx installs from outside the Web Store.');
    console.log('   For distribution, consider the Chrome Web Store or enterprise policies.');

  } catch (err) {
    console.error('❌ Error creating .crx:', err.message);
    process.exit(1);
  }
}

createCrx();
