import { NextRequest, NextResponse } from 'next/server';
import { Keypair, PublicKey, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const runtime = 'nodejs';
export const maxDuration = 120; // Allow up to 120 seconds for withdraw (ZK proof generation)

const LOG_PREFIX = '[API:withdraw]';

function log(level: 'info' | 'warn' | 'error' | 'debug', message: string, data?: unknown) {
  const timestamp = new Date().toISOString();
  const prefix = `${timestamp} ${LOG_PREFIX}`;
  
  if (data) {
    console[level](`${prefix} ${message}`, data);
  } else {
    console[level](`${prefix} ${message}`);
  }
}

/**
 * Dynamically load Privacy Cash SDK
 * Load the vendored SDK directly from the repo so its circuit assets can be
 * traced from project files instead of from a pnpm external package path.
 */
async function loadPrivacyCash() {
  try {
    if (process.env.NODE_ENV !== 'production') {
      return await import('../../../../vendor/privacycash-sdk/dist/index.js');
    }

    const sdkPath = path.join(process.cwd(), 'vendor/privacycash-sdk/dist/index.js');
    const sdkUrl = pathToFileURL(sdkPath).href;
    return await import(/* webpackIgnore: true */ sdkUrl);
  } catch (error) {
    log('error', 'Failed to load Privacy Cash SDK', { error });
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Privacy Cash SDK load failed: ${errorMessage}`);
  }
}

/**
 * Privacy Cash Withdraw API
 * 
 * Withdraws SOL from the Privacy Cash shielded pool to a recipient address.
 * Generates a ZK proof client-side via the SDK.
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  log('info', '═══════════════════════════════════════════════════════');
  log('info', 'WITHDRAW REQUEST RECEIVED');
  
  try {
    const body = await request.json();
    const { ownerSecretKey, recipientAddress, lamports, cluster = 'mainnet-beta' } = body;

    log('info', 'Request parameters:', {
      recipientAddress,
      lamports,
      lamportsSol: lamports ? lamports / LAMPORTS_PER_SOL : 0,
      cluster,
      hasSecretKey: !!ownerSecretKey && Array.isArray(ownerSecretKey),
    });

    // Validate inputs
    if (!ownerSecretKey || !Array.isArray(ownerSecretKey) || ownerSecretKey.length !== 64) {
      log('error', 'Invalid owner secret key');
      return NextResponse.json(
        { error: 'Invalid owner secret key' },
        { status: 400 }
      );
    }

    if (!recipientAddress) {
      log('error', 'Missing recipient address');
      return NextResponse.json(
        { error: 'Recipient address is required' },
        { status: 400 }
      );
    }

    let recipientPubkey: PublicKey;
    try {
      recipientPubkey = new PublicKey(recipientAddress);
    } catch {
      log('error', 'Invalid recipient address format', { recipientAddress });
      return NextResponse.json(
        { error: 'Invalid recipient address format' },
        { status: 400 }
      );
    }

    if (!lamports || typeof lamports !== 'number' || lamports <= 0) {
      log('error', 'Invalid lamports amount', { lamports });
      return NextResponse.json(
        { error: 'Invalid lamports amount' },
        { status: 400 }
      );
    }

    // Create keypair from secret key
    const keypair = Keypair.fromSecretKey(Uint8Array.from(ownerSecretKey));
    log('info', `Shield wallet: ${keypair.publicKey.toBase58()}`);
    log('info', `Recipient: ${recipientPubkey.toBase58()}`);

    // Get RPC URL
    const rpcUrl = cluster === 'devnet'
      ? 'https://api.devnet.solana.com'
      : getServerSolanaRpcUrl();

    log('info', 'Configuration:', {
      rpcUrl: rpcUrl.slice(0, 50) + '...',
      cluster,
      amount: `${lamports / LAMPORTS_PER_SOL} SOL`,
    });

    // Use the Privacy Cash SDK
    log('info', 'Loading Privacy Cash SDK...');
    const { PrivacyCash } = await loadPrivacyCash();
    log('debug', 'Privacy Cash SDK loaded successfully');

    log('info', 'Initializing Privacy Cash instance...');
    // IMPORTANT: Pass raw Uint8Array instead of Keypair object
    const secretKeyArray = Uint8Array.from(ownerSecretKey);
    
    const pc = new PrivacyCash({
      RPC_url: rpcUrl,
      owner: secretKeyArray,
      enableDebug: true,
    });
    log('debug', 'Privacy Cash instance created');

    // Check private balance first
    log('info', 'Checking private balance...');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const balanceResult: any = await pc.getPrivateBalance();
    const privateBalance = typeof balanceResult === 'number' 
      ? balanceResult 
      : (balanceResult?.lamports ?? 0);
    log('info', `Private balance: ${privateBalance / LAMPORTS_PER_SOL} SOL`);

    if (privateBalance < lamports) {
      log('error', 'Insufficient private balance', {
        available: privateBalance / LAMPORTS_PER_SOL,
        required: lamports / LAMPORTS_PER_SOL,
      });
      return NextResponse.json(
        { 
          error: 'Insufficient private balance',
          available: privateBalance,
          required: lamports,
        },
        { status: 400 }
      );
    }

    log('info', '>>> Calling SDK withdraw() - generating ZK proof...');
    const withdrawStartTime = Date.now();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any = await pc.withdraw({
      lamports,
      recipientAddress: recipientPubkey.toBase58(),
    });
    
    const withdrawDuration = Date.now() - withdrawStartTime;
    log('info', `<<< SDK withdraw() completed in ${withdrawDuration}ms`);

    // Generate signature ID if not returned - SDK may return tx or signature
    const signature = result?.signature || result?.tx || `withdraw-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    
    log('info', 'Withdrawal successful!', {
      signature,
      duration: `${withdrawDuration}ms`,
      isPartial: result?.isPartial,
      explorerUrl: signature.startsWith('withdraw-') ? 'N/A' : `https://solscan.io/tx/${signature}`,
    });

    const totalDuration = Date.now() - startTime;
    log('info', `Total request time: ${totalDuration}ms`);
    log('info', '═══════════════════════════════════════════════════════');

    return NextResponse.json({
      signature,
      lamports,
      recipientAddress: recipientPubkey.toBase58(),
      isPartial: result?.isPartial || false,
      durationMs: withdrawDuration,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    log('error', 'WITHDRAW FAILED', {
      error: errorMessage,
      stack: errorStack,
    });
    log('info', '═══════════════════════════════════════════════════════');
    
    return NextResponse.json(
      { 
        error: 'Privacy Cash withdraw failed',
        message: errorMessage,
        details: error instanceof Error ? error.toString() : String(error),
      },
      { status: 500 }
    );
  }
}
