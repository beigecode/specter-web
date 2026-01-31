// ============================================================================
// Specter Wallet - Solana Client Utilities
// SOL transfers, SPL token operations, balance fetching
// ============================================================================

import {
  Connection,
  PublicKey,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  Keypair,
  sendAndConfirmTransaction,
  ComputeBudgetProgram,
} from '@solana/web3.js';
import {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountInstruction,
  createTransferInstruction,
  TOKEN_PROGRAM_ID,
  getAccount,
  getMint,
} from '@solana/spl-token';

// ============================================================================
// Types
// ============================================================================

export interface TokenBalance {
  mint: string;
  symbol: string;
  name: string;
  balance: string;
  decimals: number;
  uiAmount: number;
}

export interface TransactionHistoryItem {
  signature: string;
  blockTime: number | null;
  slot: number | null;
  type: 'send' | 'receive' | 'unknown';
  status: 'success' | 'failed';
  amount?: number;
  otherParty?: string;
  fee?: number;
}

// ============================================================================
// Connection Management
// ============================================================================

let _connection: Connection | null = null;

/**
 * Get or create a Solana connection
 */
export function getConnection(rpcUrl?: string): Connection {
  const url = rpcUrl || 'https://api.devnet.solana.com';
  if (!_connection || _connection.rpcEndpoint !== url) {
    _connection = new Connection(url, 'confirmed');
  }
  return _connection;
}

/**
 * Set a new RPC endpoint
 */
export function setRpcEndpoint(rpcUrl: string): Connection {
  _connection = new Connection(rpcUrl, 'confirmed');
  return _connection;
}

// ============================================================================
// Balance Operations
// ============================================================================

/**
 * Get SOL balance for an address
 */
export async function getSolBalance(
  publicKey: string,
  connection?: Connection
): Promise<number> {
  const conn = connection || getConnection();
  const pubkey = new PublicKey(publicKey);
  const balance = await conn.getBalance(pubkey);
  return balance / LAMPORTS_PER_SOL;
}

/**
 * Get all token balances for an address
 */
export async function getTokenBalances(
  publicKey: string,
  connection?: Connection
): Promise<TokenBalance[]> {
  const conn = connection || getConnection();
  const pubkey = new PublicKey(publicKey);

  const tokenAccounts = await conn.getParsedTokenAccountsByOwner(pubkey, {
    programId: TOKEN_PROGRAM_ID,
  });

  const balances: TokenBalance[] = [];

  for (const { account } of tokenAccounts.value) {
    const parsed = account.data.parsed;
    if (parsed.type === 'account') {
      const info = parsed.info;
      balances.push({
        mint: info.mint,
        symbol: '', // Would need token registry lookup
        name: '',
        balance: info.tokenAmount.amount,
        decimals: info.tokenAmount.decimals,
        uiAmount: info.tokenAmount.uiAmount || 0,
      });
    }
  }

  return balances;
}

/**
 * Get a specific SPL token balance
 */
export async function getSplTokenBalance(
  publicKey: string,
  mintAddress: string,
  connection?: Connection
): Promise<{ balance: string; decimals: number; uiAmount: number }> {
  const conn = connection || getConnection();
  const pubkey = new PublicKey(publicKey);
  const mint = new PublicKey(mintAddress);

  const ata = await getAssociatedTokenAddress(mint, pubkey);

  try {
    const account = await getAccount(conn, ata);
    const mintInfo = await getMint(conn, mint);

    return {
      balance: account.amount.toString(),
      decimals: mintInfo.decimals,
      uiAmount: Number(account.amount) / Math.pow(10, mintInfo.decimals),
    };
  } catch {
    // Account doesn't exist
    return { balance: '0', decimals: 0, uiAmount: 0 };
  }
}

// ============================================================================
// Transfer Operations
// ============================================================================

/**
 * Priority fee levels (in micro-lamports per compute unit)
 */
const PRIORITY_FEES = {
  low: 1000,
  medium: 10000,
  high: 100000,
};

/**
 * Add priority fee instructions to a transaction
 */
function addPriorityFee(
  transaction: Transaction,
  priority: 'low' | 'medium' | 'high' = 'medium'
): Transaction {
  const priorityFee = PRIORITY_FEES[priority];

  transaction.add(
    ComputeBudgetProgram.setComputeUnitLimit({ units: 200000 }),
    ComputeBudgetProgram.setComputeUnitPrice({ microLamports: priorityFee })
  );

  return transaction;
}

/**
 * Transfer SOL from one account to another
 */
export async function transferSol(
  fromKeypair: Keypair,
  toPublicKey: string,
  amount: number,
  options?: {
    connection?: Connection;
    priority?: 'low' | 'medium' | 'high';
  }
): Promise<string> {
  const conn = options?.connection || getConnection();
  const toPubkey = new PublicKey(toPublicKey);

  let transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: fromKeypair.publicKey,
      toPubkey: toPubkey,
      lamports: Math.floor(amount * LAMPORTS_PER_SOL),
    })
  );

  if (options?.priority) {
    transaction = addPriorityFee(transaction, options.priority);
  }

  const signature = await sendAndConfirmTransaction(conn, transaction, [fromKeypair]);
  return signature;
}

/**
 * Transfer SPL tokens from one account to another
 */
export async function transferSplToken(
  fromKeypair: Keypair,
  toPublicKey: string,
  mintAddress: string,
  amount: string, // Raw amount (not UI amount)
  options?: {
    connection?: Connection;
    priority?: 'low' | 'medium' | 'high';
  }
): Promise<string> {
  const conn = options?.connection || getConnection();
  const toPubkey = new PublicKey(toPublicKey);
  const mint = new PublicKey(mintAddress);

  // Get source ATA
  const sourceAta = await getAssociatedTokenAddress(mint, fromKeypair.publicKey);

  // Get destination ATA
  const destAta = await getAssociatedTokenAddress(mint, toPubkey);

  const instructions = [];

  // Check if destination ATA exists
  const destAtaInfo = await conn.getAccountInfo(destAta);
  if (!destAtaInfo) {
    // Create destination ATA
    instructions.push(
      createAssociatedTokenAccountInstruction(
        fromKeypair.publicKey, // payer
        destAta, // ata
        toPubkey, // owner
        mint // mint
      )
    );
  }

  // Add transfer instruction
  instructions.push(
    createTransferInstruction(
      sourceAta,
      destAta,
      fromKeypair.publicKey,
      BigInt(amount)
    )
  );

  let transaction = new Transaction().add(...instructions);

  if (options?.priority) {
    transaction = addPriorityFee(transaction, options.priority);
  }

  const signature = await sendAndConfirmTransaction(conn, transaction, [fromKeypair]);
  return signature;
}

// ============================================================================
// Transaction History
// ============================================================================

/**
 * Get recent transaction history for an address
 */
export async function getTransactionHistory(
  publicKey: string,
  limit: number = 10,
  connection?: Connection
): Promise<TransactionHistoryItem[]> {
  const conn = connection || getConnection();
  const pubkey = new PublicKey(publicKey);

  try {
    // Get recent signatures
    const signatures = await conn.getSignaturesForAddress(pubkey, { limit });

    if (signatures.length === 0) {
      return [];
    }

    // Get parsed transactions for more details
    const history: TransactionHistoryItem[] = [];

    for (const sig of signatures) {
      try {
        const tx = await conn.getParsedTransaction(sig.signature, {
          maxSupportedTransactionVersion: 0,
        });

        let type: 'send' | 'receive' | 'unknown' = 'unknown';
        let amount: number | undefined;
        let otherParty: string | undefined;
        let fee: number | undefined;

        if (tx) {
          fee = tx.meta?.fee ? tx.meta.fee / LAMPORTS_PER_SOL : undefined;

          // Look for SOL transfers
          const instructions = tx.transaction.message.instructions;
          for (const ix of instructions) {
            if ('parsed' in ix && ix.program === 'system' && ix.parsed?.type === 'transfer') {
              const { source, destination, lamports } = ix.parsed.info;
              amount = lamports / LAMPORTS_PER_SOL;

              if (source === publicKey) {
                type = 'send';
                otherParty = destination;
              } else if (destination === publicKey) {
                type = 'receive';
                otherParty = source;
              }
              break;
            }
          }
        }

        history.push({
          signature: sig.signature,
          blockTime: sig.blockTime ?? null,
          slot: sig.slot ?? null,
          type,
          status: sig.err ? 'failed' : 'success',
          amount,
          otherParty,
          fee,
        });
      } catch {
        // If we can't parse the tx, still add basic info
        history.push({
          signature: sig.signature,
          blockTime: sig.blockTime ?? null,
          slot: sig.slot ?? null,
          type: 'unknown',
          status: sig.err ? 'failed' : 'success',
        });
      }
    }

    return history;
  } catch (err) {
    console.error('Failed to fetch transaction history:', err);
    return [];
  }
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if an address is a valid Solana public key
 */
export function isValidPublicKey(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

/**
 * Get the associated token address for a wallet and mint
 */
export async function getAta(
  walletAddress: string,
  mintAddress: string
): Promise<string> {
  const wallet = new PublicKey(walletAddress);
  const mint = new PublicKey(mintAddress);
  const ata = await getAssociatedTokenAddress(mint, wallet);
  return ata.toString();
}

/**
 * Request an airdrop (devnet/testnet only)
 */
export async function requestAirdrop(
  publicKey: string,
  amount: number = 1,
  connection?: Connection
): Promise<string> {
  const conn = connection || getConnection();
  const pubkey = new PublicKey(publicKey);
  const signature = await conn.requestAirdrop(pubkey, amount * LAMPORTS_PER_SOL);
  await conn.confirmTransaction(signature);
  return signature;
}
