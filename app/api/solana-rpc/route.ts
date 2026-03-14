import { NextRequest, NextResponse } from 'next/server';
import { getServerSolanaRpcUrl } from '@/src/lib/solana-rpc';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const body = await request.text();

  const upstream = await fetch(getServerSolanaRpcUrl(), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body,
    cache: 'no-store',
  });

  const responseBody = await upstream.text();

  return new NextResponse(responseBody, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}
