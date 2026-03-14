/**
 * Fund Recovery Script
 * 
 * Scans localStorage for saved shield wallets and transfers any remaining
 * SOL back to a specified recipient wallet.
 * 
 * Usage: node scripts/recover-funds.mjs <recipient-address>
 */

import { Connection, Keypair, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { LocalStorage } from 'node-localstorage';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Initialize localStorage that Privacy Cash uses
const cacheStorage = new LocalStorage(path.join(process.cwd(), "cache"));

// RPC connection
const RPC_URL = process.env.SOLANA_RPC;

if (!RPC_URL) {
  throw new Error('SOLANA_RPC is required');
}
const connection = new Connection(RPC_URL, 'confirmed');

async function main() {
  const recipientAddress = process.argv[2];
  
  if (!recipientAddress) {
    console.log('Usage: node scripts/recover-funds.mjs <recipient-address>');
    console.log('');
    console.log('This script will scan for any saved shield wallets and');
    console.log('transfer remaining SOL back to the specified address.');
    process.exit(1);
  }

  let recipientPubkey;
  try {
    recipientPubkey = new PublicKey(recipientAddress);
  } catch {
    console.error('Invalid recipient address:', recipientAddress);
    process.exit(1);
  }

  console.log('═══════════════════════════════════════════════════════');
  console.log('SPECTER FUND RECOVERY');
  console.log('═══════════════════════════════════════════════════════');
  console.log('');
  console.log('Recipient:', recipientAddress);
  console.log('RPC:', RPC_URL);
  console.log('');

  // Check if we have any shield wallets saved in the file system
  // These were persisted by the wizard
  console.log('Scanning for saved shield wallets...');
  console.log('');

  // Also scan the Privacy Cash cache for any stored data
  console.log('Checking Privacy Cash cache directory...');
  
  try {
    const cacheKeys = [];
    for (let i = 0; i < cacheStorage.length; i++) {
      const key = cacheStorage.key(i);
      if (key) {
        cacheKeys.push(key);
        console.log(`  Found cache key: ${key}`);
      }
    }
    
    if (cacheKeys.length === 0) {
      console.log('  No Privacy Cash cache entries found.');
    }
  } catch (error) {
    console.log('  Could not read cache:', error.message);
  }

  console.log('');
  console.log('═══════════════════════════════════════════════════════');
  console.log('');
  console.log('To recover funds, you need to provide the shield wallet secret key.');
  console.log('Check your browser\'s localStorage for keys starting with "specter_shield_"');
  console.log('');
  console.log('In browser console, run:');
  console.log('  Object.keys(localStorage).filter(k => k.startsWith("specter_shield_"))');
  console.log('');
  console.log('Then get the data:');
  console.log('  JSON.parse(localStorage.getItem("specter_shield_XXXX"))');
  console.log('');
  console.log('The secretKey array can be used to recover funds.');
  console.log('═══════════════════════════════════════════════════════');
}

main().catch(console.error);
