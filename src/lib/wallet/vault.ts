// ============================================================================
// Web Wallet Vault - Browser-based encrypted storage
// ============================================================================

import * as bip39 from 'bip39';
import { Keypair } from '@solana/web3.js';
import { hmac } from '@noble/hashes/hmac.js';
import { sha512 } from '@noble/hashes/sha2.js';
import bs58 from 'bs58';
import { encrypt, decrypt } from './crypto';

const VAULT_STORAGE_KEY = 'specter_web_vault';
const STARPAY_STORAGE_KEY = 'specter_starpay';
export const SERVER_MANAGED_STARPAY_KEY = 'server-managed';

// ============================================================================
// Types
// ============================================================================

export interface VaultAccount {
  publicKey: string;
  name: string;
  derivationPath: string;
  index: number;
}

export interface EncryptedVault {
  version: number;
  encrypted: string;
  salt: string;
  iv: string;
  accounts: VaultAccount[];
}

interface DecryptedVault {
  mnemonic: string;
  accounts: VaultAccount[];
}

export interface StarpaySettings {
  apiKey: string;
  savedOrders: SavedOrder[];
}

export interface SavedOrder {
  orderId: string;
  amount: number;
  cardType: 'visa' | 'mastercard';
  email: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'expired';
  createdAt: string;
  paymentAddress?: string;
  paymentAmountSol?: number;
  txSignature?: string;
  expiresAt?: string;
}

function normalizeStarpaySettings(settings?: Partial<StarpaySettings> | null): StarpaySettings {
  return {
    apiKey: settings?.apiKey || SERVER_MANAGED_STARPAY_KEY,
    savedOrders: Array.isArray(settings?.savedOrders) ? settings.savedOrders : [],
  };
}

// ============================================================================
// SLIP-0010 Ed25519 HD Key Derivation
// ============================================================================

const ED25519_CURVE = 'ed25519 seed';
const HARDENED_OFFSET = 0x80000000;

interface DerivedKey {
  key: Uint8Array;
  chainCode: Uint8Array;
}

function getMasterKeyFromSeed(seed: Uint8Array): DerivedKey {
  const I = hmac(sha512, new TextEncoder().encode(ED25519_CURVE), seed);
  const IL = I.slice(0, 32);
  const IR = I.slice(32);
  return { key: IL, chainCode: IR };
}

function deriveChildKey(parentKey: DerivedKey, index: number): DerivedKey {
  const indexBuffer = new Uint8Array(4);
  const view = new DataView(indexBuffer.buffer);
  view.setUint32(0, index + HARDENED_OFFSET, false);

  const data = new Uint8Array(1 + 32 + 4);
  data[0] = 0x00;
  data.set(parentKey.key, 1);
  data.set(indexBuffer, 33);

  const I = hmac(sha512, parentKey.chainCode, data);
  const IL = I.slice(0, 32);
  const IR = I.slice(32);

  return { key: IL, chainCode: IR };
}

function derivePath(path: string, seed: Uint8Array): DerivedKey {
  const segments = path
    .split('/')
    .slice(1)
    .map((segment) => {
      const isHardened = segment.endsWith("'");
      return parseInt(isHardened ? segment.slice(0, -1) : segment, 10);
    });

  let derived = getMasterKeyFromSeed(seed);
  for (const index of segments) {
    derived = deriveChildKey(derived, index);
  }
  return derived;
}

// ============================================================================
// Mnemonic Generation & Validation
// ============================================================================

export function generateMnemonic(): string {
  return bip39.generateMnemonic(128); // 12 words
}

export function validateMnemonic(mnemonic: string): boolean {
  const normalized = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');
  const words = normalized.split(' ');
  
  // Must be 12 or 24 words
  if (words.length !== 12 && words.length !== 24) {
    return false;
  }
  
  // Use strict BIP-39 validation - this checks:
  // 1. All words are in the BIP-39 wordlist
  // 2. The checksum is valid
  // Do NOT fallback to seed derivation as that accepts any input
  return bip39.validateMnemonic(normalized);
}

// ============================================================================
// Key Derivation
// ============================================================================

export function deriveKeypair(mnemonic: string, accountIndex: number = 0): Keypair {
  const normalized = mnemonic.trim().toLowerCase().replace(/\s+/g, ' ');
  const seed = bip39.mnemonicToSeedSync(normalized);
  const path = `m/44'/501'/${accountIndex}'/0'`;
  const derived = derivePath(path, new Uint8Array(seed));
  return Keypair.fromSeed(derived.key);
}

export function getPublicKeyString(keypair: Keypair): string {
  return keypair.publicKey.toBase58();
}

export function getPrivateKeyBase58(keypair: Keypair): string {
  return bs58.encode(keypair.secretKey);
}

// ============================================================================
// Vault Storage (localStorage)
// ============================================================================

export function hasVault(): boolean {
  if (typeof window === 'undefined') return false;
  return !!localStorage.getItem(VAULT_STORAGE_KEY);
}

export function getStoredVault(): EncryptedVault | null {
  if (typeof window === 'undefined') return null;
  const stored = localStorage.getItem(VAULT_STORAGE_KEY);
  if (!stored) return null;
  try {
    return JSON.parse(stored);
  } catch {
    return null;
  }
}

export function saveVault(vault: EncryptedVault): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
}

export function clearVault(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(VAULT_STORAGE_KEY);
  localStorage.removeItem(STARPAY_STORAGE_KEY);
}

// ============================================================================
// Vault Operations
// ============================================================================

export async function createVault(password: string): Promise<{
  vault: EncryptedVault;
  mnemonic: string;
  firstAccount: VaultAccount;
}> {
  const mnemonic = generateMnemonic();
  const keypair = deriveKeypair(mnemonic, 0);

  const firstAccount: VaultAccount = {
    publicKey: getPublicKeyString(keypair),
    name: 'Account 1',
    derivationPath: `m/44'/501'/0'/0'`,
    index: 0,
  };

  const vaultData: DecryptedVault = {
    mnemonic,
    accounts: [firstAccount],
  };

  const { encrypted, salt, iv } = await encrypt(JSON.stringify(vaultData), password);

  const vault: EncryptedVault = {
    version: 1,
    encrypted,
    salt,
    iv,
    accounts: [firstAccount],
  };

  saveVault(vault);
  return { vault, mnemonic, firstAccount };
}

export async function importVault(
  mnemonic: string,
  password: string
): Promise<{ vault: EncryptedVault; firstAccount: VaultAccount }> {
  if (!validateMnemonic(mnemonic)) {
    throw new Error('Invalid mnemonic phrase');
  }

  const keypair = deriveKeypair(mnemonic, 0);

  const firstAccount: VaultAccount = {
    publicKey: getPublicKeyString(keypair),
    name: 'Account 1',
    derivationPath: `m/44'/501'/0'/0'`,
    index: 0,
  };

  const vaultData: DecryptedVault = {
    mnemonic,
    accounts: [firstAccount],
  };

  const { encrypted, salt, iv } = await encrypt(JSON.stringify(vaultData), password);

  const vault: EncryptedVault = {
    version: 1,
    encrypted,
    salt,
    iv,
    accounts: [firstAccount],
  };

  saveVault(vault);
  return { vault, firstAccount };
}

export async function unlockVault(
  vault: EncryptedVault,
  password: string
): Promise<DecryptedVault> {
  try {
    const decrypted = await decrypt(vault.encrypted, password, vault.salt, vault.iv);
    return JSON.parse(decrypted) as DecryptedVault;
  } catch {
    throw new Error('Invalid password');
  }
}

export function getKeypairFromVault(decryptedVault: DecryptedVault, accountIndex: number): Keypair {
  return deriveKeypair(decryptedVault.mnemonic, accountIndex);
}

// ============================================================================
// Starpay Settings Storage
// ============================================================================

export function getStarpaySettings(): StarpaySettings {
  if (typeof window === 'undefined') {
    return normalizeStarpaySettings();
  }
  const stored = localStorage.getItem(STARPAY_STORAGE_KEY);
  if (!stored) {
    return normalizeStarpaySettings();
  }
  try {
    return normalizeStarpaySettings(JSON.parse(stored) as Partial<StarpaySettings>);
  } catch {
    return normalizeStarpaySettings();
  }
}

export function saveStarpaySettings(settings: StarpaySettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STARPAY_STORAGE_KEY, JSON.stringify(normalizeStarpaySettings(settings)));
}

export function saveStarpayApiKey(apiKey: string): void {
  const settings = getStarpaySettings();
  settings.apiKey = apiKey;
  saveStarpaySettings(settings);
}

export function addSavedOrder(order: SavedOrder): void {
  const settings = getStarpaySettings();
  settings.savedOrders.unshift(order);
  // Keep only last 50
  if (settings.savedOrders.length > 50) {
    settings.savedOrders = settings.savedOrders.slice(0, 50);
  }
  saveStarpaySettings(settings);
}

export function updateOrderStatus(orderId: string, status: SavedOrder['status'], txSignature?: string): void {
  const settings = getStarpaySettings();
  const order = settings.savedOrders.find(o => o.orderId === orderId);
  if (order) {
    order.status = status;
    if (txSignature) {
      order.txSignature = txSignature;
    }
    saveStarpaySettings(settings);
  }
}
