/**
 * Postinstall script to copy WASM files from @lightprotocol/hasher.rs
 * to the location expected by the browser bundle.
 * 
 * This is needed because the SDK's browser bundle uses import.meta.url
 * to resolve WASM files, which doesn't work well in bundled Node.js environments.
 */

import { copyFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const nodeModules = join(__dirname, '..', 'node_modules');

// Possible locations for hasher.rs (may be hoisted or nested)
const possiblePaths = [
  join(nodeModules, '@lightprotocol/hasher.rs/dist'),
  join(nodeModules, 'privacycash/node_modules/@lightprotocol/hasher.rs/dist'),
];

const wasmFiles = [
  'light_wasm_hasher_bg.wasm',
  'hasher_wasm_simd_bg.wasm',
];

const targetSubdir = 'browser-fat/es';

let copied = 0;

for (const basePath of possiblePaths) {
  if (!existsSync(basePath)) {
    continue;
  }

  const targetDir = join(basePath, targetSubdir);
  
  // Create target directory if it doesn't exist
  if (!existsSync(targetDir)) {
    try {
      mkdirSync(targetDir, { recursive: true });
    } catch {
      continue;
    }
  }

  for (const wasmFile of wasmFiles) {
    const src = join(basePath, wasmFile);
    const dest = join(targetDir, wasmFile);

    if (existsSync(src)) {
      try {
        copyFileSync(src, dest);
        copied++;
        console.log(`✓ Copied ${wasmFile} to ${targetSubdir}/`);
      } catch (err) {
        console.warn(`⚠ Failed to copy ${wasmFile}: ${err.message}`);
      }
    }
  }
}

if (copied > 0) {
  console.log(`\n✓ WASM files setup complete (${copied} files copied)`);
} else {
  console.log('⚠ No WASM files found to copy (this may be ok if SDK not installed yet)');
}
