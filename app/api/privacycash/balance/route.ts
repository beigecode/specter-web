import { NextRequest, NextResponse } from 'next/server';
import { Keypair, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
export const runtime = 'nodejs';
export const maxDuration = 30;

const LOG_PREFIX = '[API:balance]';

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
 * Privacy Cash Balance API
 * 
 * Returns the shielded balance for a given owner.
 */
export async function POST(request: NextRequest) {
  log('info', '═══════════════════════════════════════════════════════');
  log('info', 'BALANCE REQUEST RECEIVED');
  
  try {
    const body = await request.json();
    const { ownerSecretKey, cluster = 'mainnet-beta' } = body;

    // Validate inputs
    if (!ownerSecretKey || !Array.isArray(ownerSecretKey) || ownerSecretKey.length !== 64) {
      log('error', 'Invalid owner secret key');
      return NextResponse.json(
        { error: 'Invalid owner secret key' },
        { status: 400 }
      );
    }

    // Create keypair from secret key
    const keypair = Keypair.fromSecretKey(Uint8Array.from(ownerSecretKey));
    log('info', `Checking balance for: ${keypair.publicKey.toBase58()}`);

    // Get RPC URL
    const rpcUrl = cluster === 'devnet'
      ? 'https://api.devnet.solana.com'
      : getServerSolanaRpcUrl();

    // Use the Privacy Cash SDK
    log('info', 'Loading Privacy Cash SDK...');
    const { PrivacyCash } = await loadPrivacyCash();
    log('debug', 'Privacy Cash SDK loaded');

    // IMPORTANT: Pass raw Uint8Array instead of Keypair object
    const secretKeyArray = Uint8Array.from(ownerSecretKey);
    
    const pc = new PrivacyCash({
      RPC_url: rpcUrl,
      owner: secretKeyArray,
      enableDebug: false,
    });

    const balanceResult = await pc.getPrivateBalance() as { lamports?: number } | number;
    // Handle both object and number return types
    const balanceNum = typeof balanceResult === 'number' 
      ? balanceResult 
      : (balanceResult?.lamports ?? 0);
    
    log('info', `Private balance: ${balanceNum / LAMPORTS_PER_SOL} SOL`);
    log('info', '═══════════════════════════════════════════════════════');

    return NextResponse.json({
      balance: balanceNum,
      balanceSOL: balanceNum / LAMPORTS_PER_SOL,
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    log('error', 'BALANCE CHECK FAILED', { error: errorMessage });
    log('info', '═══════════════════════════════════════════════════════');
    
    return NextResponse.json(
      { 
        error: 'Failed to check private balance',
        message: errorMessage,
      },
      { status: 500 }
    );
  }
}
