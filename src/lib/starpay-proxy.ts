import { NextResponse } from 'next/server';

const STARPAY_BASE_URL = 'https://www.starpay.cards/api/v1';

export const STARPAY_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function getStarpayApiKey(): string {
  const apiKey = process.env.STARPAY_API_KEY || process.env.CARD_PROVIDER_API_KEY;
  if (!apiKey) {
    throw new Error('Starpay API key is not configured on the server. Set STARPAY_API_KEY in Vercel.');
  }
  return apiKey;
}

export function starpayOptionsResponse(): NextResponse {
  return new NextResponse(null, {
    status: 204,
    headers: STARPAY_CORS_HEADERS,
  });
}

export function starpayJson(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, {
    status,
    headers: STARPAY_CORS_HEADERS,
  });
}

export function starpayError(message: string, status = 500): NextResponse {
  return starpayJson(
    {
      success: false,
      error: message,
      message,
    },
    status
  );
}

export async function callStarpay(
  path: string,
  init?: RequestInit
): Promise<{ data: unknown; status: number }> {
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${getStarpayApiKey()}`);

  const response = await fetch(`${STARPAY_BASE_URL}${path}`, {
    ...init,
    headers,
  });

  const rawBody = await response.text();

  if (!rawBody) {
    return { data: null, status: response.status };
  }

  try {
    return {
      data: JSON.parse(rawBody),
      status: response.status,
    };
  } catch {
    return {
      data: {
        success: false,
        error: 'Invalid response from Starpay',
        message: rawBody,
      },
      status: 502,
    };
  }
}
