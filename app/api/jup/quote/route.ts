import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Mock quote for development when API is unavailable
function getMockQuote(sell: string, buy: string, amt: string) {
  return {
    inputMint: sell,
    inAmount: amt,
    outputMint: buy,
    outAmount: amt, // 1:1 for SOL to SOL
    otherAmountThreshold: amt,
    swapMode: 'ExactIn',
    slippageBps: 50,
    platformFee: null,
    priceImpactPct: '0',
    routePlan: [],
    contextSlot: 0,
    timeTaken: 0.1,
  };
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const sell = searchParams.get('sell');
    const buy = searchParams.get('buy');
    const amt = searchParams.get('amt');
    const slippageBps = searchParams.get('slippageBps') || '50';
    const useMock = searchParams.get('mock') === 'true' || process.env.NODE_ENV === 'development';

    if (!sell || !buy || !amt) {
      return NextResponse.json(
        { error: 'Missing required parameters: sell, buy, amt' },
        { status: 400 }
      );
    }

    // Jupiter API v1 (new endpoint - quote-api.jup.ag is deprecated)
    // Free tier: lite-api.jup.ag
    const jupiterUrl = `https://lite-api.jup.ag/swap/v1/quote?inputMint=${sell}&outputMint=${buy}&amount=${amt}&slippageBps=${slippageBps}`;
    
    let timeoutId: NodeJS.Timeout | null = null;
    try {
      // Create abort controller for timeout
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const response = await fetch(jupiterUrl, {
        headers: {
          'Accept': 'application/json',
        },
        signal: controller.signal,
      });
      
      if (timeoutId) clearTimeout(timeoutId);
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Jupiter API error: ${errorText}`);
      }

      const data = await response.json();
      return NextResponse.json(data);
    } catch (fetchError: unknown) {
      // Clear timeout if it was set
      if (timeoutId) clearTimeout(timeoutId);
      
      const error = fetchError as Error & { code?: string };
      
      // If it's a network/DNS error and we're in development, return mock
      if ((error.code === 'ENOTFOUND' || error.name === 'AbortError' || error.message?.includes('fetch failed')) && useMock) {
        console.warn('Jupiter API unavailable, returning mock quote:', error.message);
        return NextResponse.json(getMockQuote(sell, buy, amt));
      }
      
      // Otherwise, throw to be caught by outer catch
      throw fetchError;
    }
  } catch (error: unknown) {
    console.error('Jupiter quote error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch quote';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
