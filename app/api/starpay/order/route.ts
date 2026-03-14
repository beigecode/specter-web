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
  const orderId = request.nextUrl.searchParams.get('orderId');

  if (!orderId) {
    return starpayError('Missing orderId', 400);
  }

  try {
    const result = await callStarpay(`/cards/order/status?orderId=${encodeURIComponent(orderId)}`);
    return starpayJson(result.data, result.status);
  } catch (error) {
    return starpayError(
      error instanceof Error ? error.message : 'Failed to fetch Starpay order status'
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, cardType, email } = body ?? {};

    if (
      typeof amount !== 'number' ||
      !Number.isFinite(amount) ||
      (cardType !== 'visa' && cardType !== 'mastercard') ||
      typeof email !== 'string' ||
      !email
    ) {
      return starpayError('Invalid card order request', 400);
    }

    const result = await callStarpay('/cards/order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount,
        cardType,
        email,
      }),
    });

    return starpayJson(result.data, result.status);
  } catch (error) {
    return starpayError(error instanceof Error ? error.message : 'Failed to create Starpay order');
  }
}
