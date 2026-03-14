// ============================================================================
// Solana Client Utilities for Web Wallet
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
import { getClientSolanaRpcUrl, getClientSolanaWsUrl } from '@/src/lib/solana-rpc';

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

export function getConnection(): Connection {
  const rpcUrl = getClientSolanaRpcUrl();

  if (!_connection || _connection.rpcEndpoint !== rpcUrl) {
    _connection = new Connection(rpcUrl, {
      commitment: 'confirmed',
      wsEndpoint: getClientSolanaWsUrl(),
    });
  }
  return _connection;
}

// ============================================================================
// Balance Operations
// ============================================================================

export async function getSolBalance(publicKey: string): Promise<number> {
  const conn = getConnection();
  const pubkey = new PublicKey(publicKey);
  const balance = await conn.getBalance(pubkey);
  return balance / LAMPORTS_PER_SOL;
}

export async function getTokenBalances(publicKey: string): Promise<TokenBalance[]> {
  const conn = getConnection();
  const pubkey = new PublicKey(publicKey);

  const tokenAccounts = await conn.getParsedTokenAccountsByOwner(pubkey, {
    programId: TOKEN_PROGRAM_ID,
  });

  const balances: TokenBalance[] = [];

  for (const { account } of tokenAccounts.value) {
    const parsed = account.data.parsed;
    if (parsed.type === 'account') {
      const info = parsed.info;
      // Only include tokens with non-zero balance
      if (info.tokenAmount.uiAmount > 0) {
        balances.push({
          mint: info.mint,
          symbol: '',
          name: '',
          balance: info.tokenAmount.amount,
          decimals: info.tokenAmount.decimals,
          uiAmount: info.tokenAmount.uiAmount || 0,
        });
      }
    }
  }

  return balances;
}

export async function getSplTokenBalance(
  publicKey: string,
  mintAddress: string
): Promise<{ balance: string; decimals: number; uiAmount: number }> {
  const conn = getConnection();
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
    return { balance: '0', decimals: 0, uiAmount: 0 };
  }
}

// ============================================================================
// Transfer Operations
// ============================================================================

const PRIORITY_FEES = {
  low: 1000,
  medium: 10000,
  high: 100000,
};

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

export async function transferSol(
  fromKeypair: Keypair,
  toPublicKey: string,
  amount: number,
  priority: 'low' | 'medium' | 'high' = 'medium'
): Promise<string> {
  const conn = getConnection();
  const toPubkey = new PublicKey(toPublicKey);

  let transaction = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: fromKeypair.publicKey,
      toPubkey: toPubkey,
      lamports: Math.floor(amount * LAMPORTS_PER_SOL),
    })
  );

  transaction = addPriorityFee(transaction, priority);

  const signature = await sendAndConfirmTransaction(conn, transaction, [fromKeypair]);
  return signature;
}

export async function transferSplToken(
  fromKeypair: Keypair,
  toPublicKey: string,
  mintAddress: string,
  amount: string,
  priority: 'low' | 'medium' | 'high' = 'medium'
): Promise<string> {
  const conn = getConnection();
  const toPubkey = new PublicKey(toPublicKey);
  const mint = new PublicKey(mintAddress);

  const sourceAta = await getAssociatedTokenAddress(mint, fromKeypair.publicKey);
  const destAta = await getAssociatedTokenAddress(mint, toPubkey);

  const instructions = [];

  const destAtaInfo = await conn.getAccountInfo(destAta);
  if (!destAtaInfo) {
    instructions.push(
      createAssociatedTokenAccountInstruction(
        fromKeypair.publicKey,
        destAta,
        toPubkey,
        mint
      )
    );
  }

  instructions.push(
    createTransferInstruction(
      sourceAta,
      destAta,
      fromKeypair.publicKey,
      BigInt(amount)
    )
  );

  let transaction = new Transaction().add(...instructions);
  transaction = addPriorityFee(transaction, priority);

  const signature = await sendAndConfirmTransaction(conn, transaction, [fromKeypair]);
  return signature;
}

// ============================================================================
// Transaction History
// ============================================================================

export async function getTransactionHistory(
  publicKey: string,
  limit: number = 10
): Promise<TransactionHistoryItem[]> {
  const conn = getConnection();
  const pubkey = new PublicKey(publicKey);

  try {
    const signatures = await conn.getSignaturesForAddress(pubkey, { limit });

    if (signatures.length === 0) {
      return [];
    }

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

export function isValidPublicKey(address: string): boolean {
  try {
    new PublicKey(address);
    return true;
  } catch {
    return false;
  }
}

export function shortenAddress(address: string, chars: number = 4): string {
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}
