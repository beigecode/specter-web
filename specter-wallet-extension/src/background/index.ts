// ============================================================================
// Specter Wallet - Service Worker (Background Script)
// Handles vault operations, signing, and message passing
// Privacy-first Solana wallet
// ============================================================================

/// <reference types="chrome"/>

// Polyfill Buffer for service worker environment
import { Buffer } from 'buffer';
(globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;

import {
  generateMnemonic,
  validateMnemonic,
  deriveKeypair,
  getPublicKeyString,
  generateQuickWallet,
  type EncryptedVault,
  type VaultAccount,
} from '../core/vault';

import {
  getSolBalance,
  getTokenBalances,
  transferSol,
  transferSplToken,
  getConnection,
  getTransactionHistory,
} from '../core/solana';

import {
  createCardOrder as starpayCreateOrder,
  getOrderStatus as starpayGetOrderStatus,
  getAccountInfo as starpayGetAccountInfo,
  getPricing as starpayGetPricing,
  type StarpayConfig,
  type CreateOrderRequest,
  type OrderStatus,
} from '../core/starpay';

import { encrypt, decrypt } from '../core/crypto';
import { sign } from '@noble/ed25519';

// Storage keys
const VAULT_STORAGE_KEY = 'specter_vault';
const SETTINGS_KEY = 'specter_settings';
const STARPAY_KEY = 'specter_starpay';
const SERVER_MANAGED_STARPAY_KEY = 'server-managed';

// Starpay config (stored separately for security)
interface SavedOrder {
  orderId: string;
  amount: number;
  cardType: 'visa' | 'mastercard';
  email: string;
  status: OrderStatus;
  createdAt: string;
  paymentAddress?: string;
  paymentAmountSol?: number;
  txSignature?: string;
  expiresAt?: string;
}

interface StarpaySettings {
  apiKey: string;
  savedCards: SavedOrder[];
  // Active order being paid (for UI state)
  pendingOrder?: {
    orderId: string;
    paymentAddress: string;
    amountSol: number;
    expiresAt: string;
  };
}

let starpaySettings: StarpaySettings = {
  apiKey: SERVER_MANAGED_STARPAY_KEY,
  savedCards: [],
};

// Network configurations
type Network = 'mainnet' | 'devnet';

const MAINNET_RPC_URL = 'https://mainnet.helius-rpc.com/?api-key=812207b6-9bc7-43f8-9ea9-080a26e539b3';
const LEGACY_MAINNET_RPC_URLS = new Set([
  'https://api.mainnet-beta.solana.com',
]);

const NETWORKS: Record<Network, { rpcUrl: string; explorerUrl: string }> = {
  mainnet: {
    rpcUrl: MAINNET_RPC_URL,
    explorerUrl: 'https://explorer.solana.com',
  },
  devnet: {
    rpcUrl: 'https://api.devnet.solana.com',
    explorerUrl: 'https://explorer.solana.com',
  },
};

// In-memory state (cleared when service worker restarts)
let isUnlocked = false;
let decryptedMnemonic: string | null = null;
let decryptedAccounts: VaultAccount[] = [];
let currentAccountIndex = 0;

// Settings
interface Settings {
  rpcEndpoint: string;
  network: Network;
}

let settings: Settings = {
  rpcEndpoint: NETWORKS.mainnet.rpcUrl,
  network: 'mainnet',
};

// Load settings on startup with error handling
chrome.storage.local.get([SETTINGS_KEY, STARPAY_KEY], (result) => {
  try {
    let shouldPersistSettings = false;

    if (result[SETTINGS_KEY]) {
      settings = { ...settings, ...result[SETTINGS_KEY] };

      // Migrate older installs that still point at the previous public mainnet RPC.
      if (
        settings.network === 'mainnet' &&
        LEGACY_MAINNET_RPC_URLS.has(settings.rpcEndpoint)
      ) {
        settings.rpcEndpoint = NETWORKS.mainnet.rpcUrl;
        shouldPersistSettings = true;
      }
    }
    if (result[STARPAY_KEY]) {
      const storedSettings = { ...starpaySettings, ...result[STARPAY_KEY] };
      starpaySettings = {
        ...storedSettings,
        apiKey: storedSettings.apiKey || SERVER_MANAGED_STARPAY_KEY,
      };
    }

    if (shouldPersistSettings) {
      chrome.storage.local.set({ [SETTINGS_KEY]: settings }, () => {
        if (chrome.runtime.lastError) {
          console.error('Failed to persist migrated settings:', chrome.runtime.lastError);
        }
      });
    }
  } catch (error) {
    console.error('Failed to load settings:', error);
  }
});

// Message handler
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message)
    .then(sendResponse)
    .catch((err) => sendResponse({ error: err.message }));
  return true; // Keep channel open for async response
});

async function handleMessage(message: { type: string; [key: string]: unknown }): Promise<unknown> {
  switch (message.type) {
    case 'GET_VAULT_STATUS':
      return getVaultStatus();

    case 'GENERATE_MNEMONIC':
      return { mnemonic: generateMnemonic() };

    case 'CREATE_VAULT':
      return createVault(message.mnemonic as string, message.password as string);

    case 'IMPORT_VAULT':
      return createVault(message.mnemonic as string, message.password as string);

    case 'UNLOCK_VAULT':
      return unlockVault(message.password as string);

    case 'LOCK_VAULT':
      return lockVault();

    case 'RESET_VAULT':
      return resetVault();

    case 'GET_ACCOUNT_INFO':
      return getAccountInfo();

    case 'GET_BALANCES':
      return getBalances();

    case 'GET_TRANSACTIONS':
      return getTransactions(message.limit as number | undefined);

    case 'SIGN_AND_SEND_TRANSFER':
      return signAndSendTransfer(
        message.to as string,
        message.amount as number,
        message.assetType as 'SOL' | 'SPL',
        message.mint as string | undefined
      );

    case 'CREATE_RECIPIENT_WALLET':
      return createRecipientWallet();

    case 'UPDATE_SETTINGS':
      return updateSettings(message.settings as Partial<Settings>);

    case 'GET_SETTINGS':
      return { settings };

    case 'GET_NETWORK':
      return { network: settings.network };

    case 'SET_NETWORK':
      return setNetwork(message.network as Network);

    case 'GET_EXPLORER_URL':
      return { 
        explorerUrl: NETWORKS[settings.network].explorerUrl,
        cluster: settings.network === 'devnet' ? '?cluster=devnet' : '',
      };

    // Provider API methods (for dApp connections)
    case 'CONNECT':
      return handleConnect();
      
    case 'DISCONNECT':
      return handleDisconnect();
      
    case 'SIGN_MESSAGE':
      return signMessage(message.message as number[]);
      
    case 'SIGN_TRANSACTION':
      return signTransaction(message.transaction as unknown);

    // Starpay API methods
    case 'STARPAY_SET_API_KEY':
      return setStarpayApiKey(message.apiKey as string);

    case 'STARPAY_GET_CONFIG':
      return getStarpayConfig();

    case 'STARPAY_CREATE_ORDER':
      return createStarpayOrder(message.request as CreateOrderRequest);

    case 'STARPAY_PAY_ORDER':
      return payStarpayOrder(
        message.orderId as string,
        message.paymentAddress as string,
        message.amountSol as number
      );

    case 'STARPAY_GET_ORDER_STATUS':
      return getStarpayOrderStatus(message.orderId as string);

    case 'STARPAY_GET_PRICING':
      return getStarpayPricing(message.amount as number);

    case 'STARPAY_GET_ACCOUNT':
      return getStarpayAccount();

    case 'STARPAY_GET_SAVED_CARDS':
      return getSavedCards();

    // Legacy handlers (for backwards compatibility)
    case 'STARPAY_CREATE_CARD':
      return createStarpayOrder(message.request as CreateOrderRequest);

    case 'STARPAY_GET_CARD_STATUS':
      return getStarpayOrderStatus(message.cardId as string);

    default:
      throw new Error(`Unknown message type: ${message.type}`);
  }
}

async function getVaultStatus() {
  let result;
  try {
    result = await chrome.storage.local.get(VAULT_STORAGE_KEY);
  } catch (storageError: unknown) {
    const error = storageError as Error;
    if (error.message?.includes('FILE_ERROR_NO_SPACE') || error.message?.includes('QUOTA_BYTES')) {
      console.error('Storage quota exceeded.');
      return { exists: false, isUnlocked: false, error: 'Storage quota exceeded' };
    }
    throw error;
  }
  const vault = result[VAULT_STORAGE_KEY] as EncryptedVault | undefined;
  
  return {
    hasVault: !!vault,
    isUnlocked,
    accountCount: vault?.accounts?.length || 0,
  };
}

async function createVault(mnemonic: string, password: string) {
  try {
    console.log('[Specter] createVault called');
    console.log('[Specter] mnemonic type:', typeof mnemonic);
    console.log('[Specter] mnemonic length:', mnemonic?.length);
    console.log('[Specter] mnemonic preview:', mnemonic?.substring(0, 50) + '...');
    
    // Validate mnemonic
    if (!validateMnemonic(mnemonic)) {
      throw new Error('Invalid mnemonic phrase');
    }

    // Derive first account
    const keypair = deriveKeypair(mnemonic, 0);
    const pubkeyString = getPublicKeyString(keypair);
    
    const firstAccount: VaultAccount = {
      publicKey: pubkeyString,
      name: 'Account 1',
      derivationPath: "m/44'/501'/0'/0'",
      index: 0,
    };

    // Encrypt the vault
    const vaultData = JSON.stringify({
      mnemonic,
      accounts: [firstAccount],
    });

    const { encrypted, salt, iv } = await encrypt(vaultData, password);

    const vault: EncryptedVault = {
      version: 1,
      encrypted,
      salt,
      iv,
      accounts: [firstAccount],
    };

    // Save to storage
    try {
      await chrome.storage.local.set({ [VAULT_STORAGE_KEY]: vault });
      await chrome.storage.local.get(VAULT_STORAGE_KEY);
    } catch (storageError: unknown) {
      const error = storageError as Error;
      if (error.message?.includes('FILE_ERROR_NO_SPACE') || error.message?.includes('QUOTA_BYTES')) {
        throw new Error('Storage quota exceeded. Please free up disk space.');
      }
      throw error;
    }

    // Unlock after creation
    isUnlocked = true;
    decryptedMnemonic = mnemonic;
    decryptedAccounts = [firstAccount];
    currentAccountIndex = 0;

    return {
      success: true,
      account: firstAccount,
    };
  } catch (err) {
    console.error('Failed to create vault:', err);
    throw err;
  }
}

async function unlockVault(password: string) {
  let result;
  try {
    result = await chrome.storage.local.get(VAULT_STORAGE_KEY);
  } catch (storageError: unknown) {
    const error = storageError as Error;
    if (error.message?.includes('FILE_ERROR_NO_SPACE') || error.message?.includes('QUOTA_BYTES')) {
      throw new Error('Storage quota exceeded.');
    }
    throw error;
  }
  
  const vault = result[VAULT_STORAGE_KEY] as EncryptedVault | undefined;
  
  if (!vault) {
    throw new Error('No vault found');
  }

  try {
    const decryptedData = await decrypt(vault.encrypted, password, vault.salt, vault.iv);
    const parsed = JSON.parse(decryptedData) as { mnemonic: string; accounts: VaultAccount[] };

    decryptedMnemonic = parsed.mnemonic;
    decryptedAccounts = parsed.accounts;
    isUnlocked = true;
    currentAccountIndex = 0;

    return {
      success: true,
      accounts: decryptedAccounts,
    };
  } catch (err) {
    console.error('Failed to unlock vault:', err);
    throw new Error('Invalid password');
  }
}

async function lockVault() {
  isUnlocked = false;
  decryptedMnemonic = null;
  decryptedAccounts = [];
  currentAccountIndex = 0;
  return { success: true };
}

async function resetVault() {
  try {
    await chrome.storage.local.remove(VAULT_STORAGE_KEY);
  } catch (storageError: unknown) {
    const error = storageError as Error;
    if (!error.message?.includes('FILE_ERROR_NO_SPACE') && !error.message?.includes('QUOTA_BYTES')) {
      throw error;
    }
  }
  isUnlocked = false;
  decryptedMnemonic = null;
  decryptedAccounts = [];
  currentAccountIndex = 0;
  return { success: true };
}

async function getAccountInfo() {
  if (!isUnlocked || decryptedAccounts.length === 0) {
    throw new Error('Wallet is locked');
  }

  const account = decryptedAccounts[currentAccountIndex];
  
  return {
    account: {
      ...account,
    },
    accountIndex: currentAccountIndex,
    totalAccounts: decryptedAccounts.length,
  };
}

async function getBalances() {
  if (!isUnlocked || decryptedAccounts.length === 0) {
    throw new Error('Wallet is locked');
  }

  const account = decryptedAccounts[currentAccountIndex];

  try {
    const connection = getConnection(settings.rpcEndpoint);
    const solBalance = await getSolBalance(account.publicKey, connection);
    const tokenBalances = await getTokenBalances(account.publicKey, connection);

    return {
      account: account.publicKey,
      solBalance,
      tokens: tokenBalances,
    };
  } catch (err) {
    console.error('Failed to fetch balances:', err);
    return {
      account: account.publicKey,
      solBalance: 0,
      tokens: [],
      error: (err as Error).message,
    };
  }
}

async function getTransactions(limit: number = 10) {
  if (!isUnlocked || decryptedAccounts.length === 0) {
    throw new Error('Wallet is locked');
  }

  const account = decryptedAccounts[currentAccountIndex];

  try {
    const connection = getConnection(settings.rpcEndpoint);
    const transactions = await getTransactionHistory(account.publicKey, limit, connection);

    return {
      account: account.publicKey,
      transactions,
    };
  } catch (err) {
    console.error('Failed to fetch transactions:', err);
    return {
      account: account.publicKey,
      transactions: [],
      error: (err as Error).message,
    };
  }
}

async function signAndSendTransfer(
  to: string,
  amount: number,
  assetType: 'SOL' | 'SPL',
  mint?: string
) {
  if (!isUnlocked || !decryptedMnemonic) {
    throw new Error('Wallet is locked');
  }

  const keypair = deriveKeypair(decryptedMnemonic, currentAccountIndex);
  const connection = getConnection(settings.rpcEndpoint);

  try {
    if (assetType === 'SOL') {
      const signature = await transferSol(keypair, to, amount, {
        connection,
        priority: 'medium',
      });

      return {
        success: true,
        signature,
        from: getPublicKeyString(keypair),
        to,
        amount,
      };
    } else {
      if (!mint) {
        throw new Error('Mint address required for SPL transfer');
      }
      
      const rawAmount = Math.floor(amount * 1e9).toString();
      
      const signature = await transferSplToken(keypair, to, mint, rawAmount, {
        connection,
        priority: 'medium',
      });

      return {
        success: true,
        signature,
        from: getPublicKeyString(keypair),
        to,
        amount,
        mint,
      };
    }
  } catch (err) {
    console.error('Transfer failed:', err);
    throw new Error(`Transfer failed: ${(err as Error).message}`);
  }
}

async function createRecipientWallet() {
  const wallet = generateQuickWallet();
  return {
    mnemonic: wallet.mnemonic,
    publicKey: wallet.publicKey,
  };
}

async function updateSettings(newSettings: Partial<Settings>) {
  settings = { ...settings, ...newSettings };
  try {
    await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  } catch (storageError: unknown) {
    const error = storageError as Error;
    if (error.message?.includes('FILE_ERROR_NO_SPACE') || error.message?.includes('QUOTA_BYTES')) {
      throw new Error('Storage quota exceeded.');
    }
    throw error;
  }
  return { success: true, settings };
}

async function setNetwork(network: Network) {
  if (!NETWORKS[network]) {
    throw new Error(`Invalid network: ${network}`);
  }
  
  settings.network = network;
  settings.rpcEndpoint = NETWORKS[network].rpcUrl;
  try {
    await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
  } catch (storageError: unknown) {
    const error = storageError as Error;
    if (error.message?.includes('FILE_ERROR_NO_SPACE') || error.message?.includes('QUOTA_BYTES')) {
      throw new Error('Storage quota exceeded.');
    }
    throw error;
  }
  
  return { 
    success: true, 
    network, 
    rpcEndpoint: settings.rpcEndpoint,
    explorerUrl: NETWORKS[network].explorerUrl,
  };
}

// ============================================================================
// Provider API Methods (for dApp connections)
// ============================================================================

async function handleConnect() {
  if (!isUnlocked || decryptedAccounts.length === 0) {
    throw new Error('Wallet is locked');
  }
  
  const account = decryptedAccounts[currentAccountIndex];
  return { publicKey: account.publicKey };
}

async function handleDisconnect() {
  // Just acknowledge - actual state management is on the page side
  return { success: true };
}

async function signMessage(messageBytes: number[]) {
  if (!isUnlocked || !decryptedMnemonic) {
    throw new Error('Wallet is locked');
  }
  
  const keypair = deriveKeypair(decryptedMnemonic, currentAccountIndex);
  const message = new Uint8Array(messageBytes);
  
  // Sign with ed25519
  const signature = await sign(message, keypair.secretKey.slice(0, 32));
  
  return { signature: Array.from(signature) };
}

async function signTransaction(_transaction: unknown) {
  if (!isUnlocked || !decryptedMnemonic) {
    throw new Error('Wallet is locked');
  }
  
  // TODO: Implement transaction signing for dApp requests
  // This requires deserializing the transaction and signing with the keypair
  throw new Error('Transaction signing not yet implemented for dApps');
}

// ============================================================================
// Starpay API Methods
// ============================================================================

async function setStarpayApiKey(apiKey: string) {
  console.log('[Starpay] Setting API key, length:', apiKey?.length);
  starpaySettings.apiKey = SERVER_MANAGED_STARPAY_KEY;
  try {
    await chrome.storage.local.set({ [STARPAY_KEY]: starpaySettings });
    console.log('[Starpay] API key saved successfully');
  } catch (storageError: unknown) {
    const error = storageError as Error;
    console.error('[Starpay] Storage error:', error);
    if (error.message?.includes('FILE_ERROR_NO_SPACE') || error.message?.includes('QUOTA_BYTES')) {
      throw new Error('Storage quota exceeded.');
    }
    throw error;
  }
  return { success: true };
}

async function getStarpayConfig() {
  return {
    hasApiKey: !!starpaySettings.apiKey,
    savedCardsCount: starpaySettings.savedCards.length,
    pendingOrder: starpaySettings.pendingOrder,
  };
}

/**
 * Create a new card order
 * Returns payment address and amount for user to send SOL
 */
async function createStarpayOrder(request: CreateOrderRequest) {
  if (!starpaySettings.apiKey) {
    throw new Error('Starpay API key not configured');
  }

  const config: StarpayConfig = {
    apiKey: starpaySettings.apiKey,
    baseUrl: 'https://www.starpay.cards/api/v1',
  };

  console.log('[Starpay] Creating order:', request);
  const result = await starpayCreateOrder(request, config);
  console.log('[Starpay] Order response:', result);
  
  // Check for error
  if ('error' in result) {
    return result;
  }
  
  // Save order to history
  const savedOrder: SavedOrder = {
    orderId: result.orderId,
    amount: request.amount,
    cardType: request.cardType,
    email: request.email,
    status: result.status,
    createdAt: new Date().toISOString(),
    paymentAddress: result.payment.address,
    paymentAmountSol: result.payment.amountSol,
    expiresAt: result.expiresAt,
  };
  
  starpaySettings.savedCards.unshift(savedOrder);
  
  // Store pending order for easy access
  starpaySettings.pendingOrder = {
    orderId: result.orderId,
    paymentAddress: result.payment.address,
    amountSol: result.payment.amountSol,
    expiresAt: result.expiresAt,
  };
  
  // Keep only last 50 orders
  if (starpaySettings.savedCards.length > 50) {
    starpaySettings.savedCards = starpaySettings.savedCards.slice(0, 50);
  }
  
  await chrome.storage.local.set({ [STARPAY_KEY]: starpaySettings });

  return result;
}

/**
 * Pay for a Starpay order by sending SOL to the payment address
 */
async function payStarpayOrder(
  orderId: string,
  paymentAddress: string,
  amountSol: number
) {
  if (!isUnlocked || !decryptedMnemonic) {
    throw new Error('Wallet is locked');
  }

  console.log('[Starpay] Paying order:', { orderId, paymentAddress, amountSol });

  const keypair = deriveKeypair(decryptedMnemonic, currentAccountIndex);
  const connection = getConnection(settings.rpcEndpoint);

  try {
    // Transfer SOL to the payment address
    const signature = await transferSol(keypair, paymentAddress, amountSol, {
      connection,
      priority: 'high', // Use high priority for payment transactions
    });

    console.log('[Starpay] Payment sent, signature:', signature);

    // Update the saved order with the transaction signature
    const savedOrder = starpaySettings.savedCards.find(c => c.orderId === orderId);
    if (savedOrder) {
      savedOrder.txSignature = signature;
      savedOrder.status = 'processing'; // Optimistically update status
      await chrome.storage.local.set({ [STARPAY_KEY]: starpaySettings });
    }

    // Clear pending order
    starpaySettings.pendingOrder = undefined;
    await chrome.storage.local.set({ [STARPAY_KEY]: starpaySettings });

    return {
      success: true,
      signature,
      orderId,
      from: getPublicKeyString(keypair),
      to: paymentAddress,
      amountSol,
    };
  } catch (err) {
    console.error('[Starpay] Payment failed:', err);
    throw new Error(`Payment failed: ${(err as Error).message}`);
  }
}

/**
 * Get order status by ID
 */
async function getStarpayOrderStatus(orderId: string) {
  if (!starpaySettings.apiKey) {
    throw new Error('Starpay API key not configured');
  }

  const config: StarpayConfig = {
    apiKey: starpaySettings.apiKey,
    baseUrl: 'https://www.starpay.cards/api/v1',
  };

  const result = await starpayGetOrderStatus(orderId, config);
  
  // Update saved order status if we have it
  if ('status' in result && result.orderId) {
    const savedOrder = starpaySettings.savedCards.find(c => c.orderId === result.orderId);
    if (savedOrder) {
      savedOrder.status = result.status;
      await chrome.storage.local.set({ [STARPAY_KEY]: starpaySettings });
    }
    
    // Clear pending order if completed or failed
    if (starpaySettings.pendingOrder?.orderId === result.orderId) {
      if (result.status === 'completed' || result.status === 'failed' || result.status === 'expired') {
        starpaySettings.pendingOrder = undefined;
        await chrome.storage.local.set({ [STARPAY_KEY]: starpaySettings });
      }
    }
  }

  return result;
}

/**
 * Get pricing for a card amount
 */
async function getStarpayPricing(amount: number) {
  if (!starpaySettings.apiKey) {
    throw new Error('Starpay API key not configured');
  }

  const config: StarpayConfig = {
    apiKey: starpaySettings.apiKey,
    baseUrl: 'https://www.starpay.cards/api/v1',
  };

  return starpayGetPricing(amount, config);
}

async function getStarpayAccount() {
  if (!starpaySettings.apiKey) {
    throw new Error('Starpay API key not configured');
  }

  const config: StarpayConfig = {
    apiKey: starpaySettings.apiKey,
    baseUrl: 'https://www.starpay.cards/api/v1',
  };

  return starpayGetAccountInfo(config);
}

async function getSavedCards() {
  return {
    cards: starpaySettings.savedCards,
  };
}

// Log when service worker starts
console.log('Specter Wallet service worker started');
