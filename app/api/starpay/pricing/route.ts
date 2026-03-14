import { NextRequest } from 'next/server';
import {
  callStarpay,
  starpayError,
  starpayJson,
  starpayOptionsResponse,
} from '@/src/lib/starpay-proxy';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return starpayOptionsResponse();
}

export async function GET(request: NextRequest) {
  const amount = request.nextUrl.searchParams.get('amount');

  if (!amount) {
    return starpayError('Missing amount', 400);
  }

  try {
    const result = await callStarpay(`/cards/price?amount=${encodeURIComponent(amount)}`);
    return starpayJson(result.data, result.status);
  } catch (error) {
    return starpayError(error instanceof Error ? error.message : 'Failed to fetch Starpay pricing');
  }
}
