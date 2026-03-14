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

export async function GET() {
  try {
    const result = await callStarpay('/me');
    return starpayJson(result.data, result.status);
  } catch (error) {
    return starpayError(error instanceof Error ? error.message : 'Failed to fetch Starpay account');
  }
}
