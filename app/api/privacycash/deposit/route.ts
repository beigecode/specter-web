import { NextRequest, NextResponse } from 'next/server';
import { Keypair, Connection, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const runtime = 'nodejs';
export const maxDuration = 120; // Allow up to 120 seconds for deposit

const LOG_PREFIX = '[API:deposit]';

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
 * Privacy Cash Deposit API
 * 
 * Deposits SOL from the shield wallet into the Privacy Cash shielded pool.
 * Uses the Privacy Cash SDK (privacycash) server-side.
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  log('info', '═══════════════════════════════════════════════════════');
  log('info', 'DEPOSIT REQUEST RECEIVED');
  log('info', 'Runtime environment:', {
    nodeVersion: process.version,
  });
  
  try {
    const body = await request.json();
    const { ownerSecretKey, lamports, cluster = 'mainnet-beta' } = body;

    log('info', 'Request parameters:', {
      lamports,
      lamportsSol: lamports ? lamports / LAMPORTS_PER_SOL : 0,
      cluster,
      hasSecretKey: !!ownerSecretKey && Array.isArray(ownerSecretKey),
      secretKeyLength: ownerSecretKey?.length,
    });

    // Validate inputs
    if (!ownerSecretKey || !Array.isArray(ownerSecretKey) || ownerSecretKey.length !== 64) {
      log('error', 'Invalid owner secret key', { 
        hasKey: !!ownerSecretKey, 
        isArray: Array.isArray(ownerSecretKey),
        length: ownerSecretKey?.length 
      });
      return NextResponse.json(
        { error: 'Invalid owner secret key' },
        { status: 400 }
      );
    }

    if (!lamports || typeof lamports !== 'number' || lamports <= 0) {
      log('error', 'Invalid lamports amount', { lamports, type: typeof lamports });
      return NextResponse.json(
        { error: 'Invalid lamports amount' },
        { status: 400 }
      );
    }

    // Create keypair from secret key
    log('debug', 'Creating keypair from secret key...');
    const keypair = Keypair.fromSecretKey(Uint8Array.from(ownerSecretKey));
    log('info', `Shield wallet: ${keypair.publicKey.toBase58()}`);

    // Get RPC URL
    const rpcUrl = cluster === 'devnet'
      ? 'https://api.devnet.solana.com'
      : getServerSolanaRpcUrl();

    log('info', 'Configuration:', {
      rpcUrl: rpcUrl.slice(0, 50) + '...',
      cluster,
      amount: `${lamports / LAMPORTS_PER_SOL} SOL`,
    });

    // Check current balance
    log('debug', 'Checking shield wallet balance...');
    const connection = new Connection(rpcUrl, 'confirmed');
    const balance = await connection.getBalance(keypair.publicKey);
    log('info', `Shield wallet balance: ${balance / LAMPORTS_PER_SOL} SOL`);

    if (balance < lamports) {
      log('error', 'Insufficient balance in shield wallet', {
        available: balance / LAMPORTS_PER_SOL,
        required: lamports / LAMPORTS_PER_SOL,
      });
      return NextResponse.json(
        { 
          error: 'Insufficient balance in shield wallet',
          available: balance,
          required: lamports,
        },
        { status: 400 }
      );
    }

    // Use the Privacy Cash SDK
    log('info', 'Loading Privacy Cash SDK...');
    const { PrivacyCash } = await loadPrivacyCash();
    log('debug', 'Privacy Cash SDK loaded successfully');

    log('info', 'Initializing Privacy Cash instance...');
    // IMPORTANT: Pass raw Uint8Array instead of Keypair object
    // This avoids "instanceof Keypair" issues with multiple @solana/web3.js versions
    const secretKeyArray = Uint8Array.from(ownerSecretKey);
    log('debug', 'Passing secret key as Uint8Array to avoid version conflicts');
    
    const pc = new PrivacyCash({
      RPC_url: rpcUrl,
      owner: secretKeyArray, // Pass raw Uint8Array instead of Keypair
      enableDebug: true,
    });
    log('debug', 'Privacy Cash instance created');

    log('info', '>>> Calling SDK deposit() - this may take a while...');
    const depositStartTime = Date.now();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any = await pc.deposit({ lamports });
    
    const depositDuration = Date.now() - depositStartTime;
    log('info', `<<< SDK deposit() completed in ${depositDuration}ms`);

    // Privacy Cash SDK may return tx, signature, or other fields
    // Generate a unique ID if signature is undefined
    const signature = result?.signature || result?.tx || `deposit-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    
    log('info', 'Deposit successful!', {
      signature,
      duration: `${depositDuration}ms`,
      explorerUrl: signature.startsWith('deposit-') ? 'N/A' : `https://solscan.io/tx/${signature}`,
      depositResult: JSON.stringify(result, null, 2),
    });

    const totalDuration = Date.now() - startTime;
    log('info', `Total request time: ${totalDuration}ms`);
    log('info', '═══════════════════════════════════════════════════════');

    return NextResponse.json({
      signature,
      lamports,
      publicKey: keypair.publicKey.toBase58(),
      durationMs: depositDuration,
      // Include deposit metadata for tracking
      commitment: result?.commitment || result?.notes?.[0]?.commitment,
      noteIndex: result?.noteIndex || result?.notes?.[0]?.index,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    const errorStack = error instanceof Error ? error.stack : undefined;
    
    log('error', 'DEPOSIT FAILED', {
      error: errorMessage,
      stack: errorStack,
    });
    log('info', '═══════════════════════════════════════════════════════');
    
    return NextResponse.json(
      { 
        error: 'Privacy Cash deposit failed',
        message: errorMessage,
        details: error instanceof Error ? error.toString() : String(error),
      },
      { status: 500 }
    );
  }
}
