import { NextRequest, NextResponse } from 'next/server';
import { Transaction, Keypair, SystemProgram, PublicKey, Connection } from '@solana/web3.js';
import { getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';

export const runtime = 'nodejs';

// Jito tip account
const JITO_TIP_ACCOUNT = new PublicKey('96gYZGLnJYVFmbjzopPSU6QiEV5fGqZNyN9nmNhvrZU4');

interface JitoSubmitRequest {
  transactions: string[]; // base64 encoded transactions
  tipAmount?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body: JitoSubmitRequest = await request.json();
    const { transactions, tipAmount = 10000 } = body;

    if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
      return NextResponse.json(
        { error: 'Missing or invalid transactions array' },
        { status: 400 }
      );
    }

    const jitoUrl = process.env.NEXT_PUBLIC_JITO_URL || 'https://ny.mainnet.block-engine.jito.wtf/api/v1/bundles';
    const connection = new Connection(
      getServerSolanaRpcUrl(),
      'confirmed'
    );

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('finalized');

    // Create tip transaction
    // Note: In production, this should be a funded keypair
    const tipKeypair = Keypair.generate();
    const tipTx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: tipKeypair.publicKey,
        toPubkey: JITO_TIP_ACCOUNT,
        lamports: tipAmount,
      })
    );
    tipTx.recentBlockhash = blockhash;
    tipTx.feePayer = tipKeypair.publicKey;
    tipTx.sign(tipKeypair);

    // Deserialize user transactions
    const deserializedTxs = transactions.map((txBase64: string) => {
      const tx = Transaction.from(Buffer.from(txBase64, 'base64'));
      return tx;
    });

    // Build bundle: tip tx first, then user txs
    const bundle = [tipTx, ...deserializedTxs].map(tx => {
      const serialized = tx.serialize({
        requireAllSignatures: false,
        verifySignatures: false,
      });
      return Buffer.from(serialized).toString('base64');
    });

    // Submit to Jito
    const response = await fetch(jitoUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bundle),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Jito API error:', errorText);
      
      // In development, return mock success
      if (process.env.NODE_ENV === 'development') {
        console.log('[jito] Development mode: returning mock bundle ID');
        return NextResponse.json({
          bundleId: `mock-bundle-${Date.now()}`,
          status: 'submitted',
          warning: 'Mock response - Jito submission failed',
        });
      }
      
      return NextResponse.json(
        { error: `Jito API error: ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json({
      bundleId: data.bundleId || data.result || 'pending',
      status: 'submitted',
    });

  } catch (error) {
    console.error('Jito submit error:', error);
    
    // In development, return mock success
    if (process.env.NODE_ENV === 'development') {
      return NextResponse.json({
        bundleId: `mock-bundle-${Date.now()}`,
        status: 'submitted',
        warning: 'Mock response - error occurred',
      });
    }
    
    return NextResponse.json(
      { error: 'Failed to submit bundle' },
      { status: 500 }
    );
  }
}
