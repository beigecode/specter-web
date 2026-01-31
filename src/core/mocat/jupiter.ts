/**
 * Jupiter Integration
 * 
 * Provides quote and swap-tx functions for Jupiter aggregator.
 * Calls server-side API routes to avoid CORS issues.
 */

'use client';

import type { JupiterQuote, QuoteReceipt } from './types';
import { SOL_MINT } from './config';

// ============================================================================
// Quote Functions
// ============================================================================

/**
 * Get a quote from Jupiter
 */
export async function getJupiterQuote(args: {
  inputMint: string;
  outputMint: string;
  amountLamports: string;
  slippageBps?: number;
}): Promise<JupiterQuote> {
  const { inputMint, outputMint, amountLamports, slippageBps = 50 } = args;

  const params = new URLSearchParams({
    sell: inputMint,
    buy: outputMint,
    amt: amountLamports,
    slippageBps: slippageBps.toString(),
  });

  const response = await fetch(`/api/jup/quote?${params.toString()}`);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    
    // If we got a mock quote in the error response, use it
    if (errorData.mockQuote) {
      return errorData.mockQuote as JupiterQuote;
    }
    
    throw new Error(errorData.error || `Jupiter quote failed: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Check if user has sufficient balance, return quote receipt
 */
export async function checkBalance(args: {
  balance: number;
  requiredAmountLamports: number;
  inputMint?: string;
  outputMint?: string;
}): Promise<QuoteReceipt> {
  const { balance, requiredAmountLamports, inputMint = SOL_MINT, outputMint = SOL_MINT } = args;

  // For now, we only support SOL → SOL (no swap needed)
  const skipSwap = balance >= requiredAmountLamports;

  if (inputMint === outputMint) {
    // No swap needed, just check balance
    return {
      inputMint,
      outputMint,
      inputAmount: requiredAmountLamports.toString(),
      outputAmount: requiredAmountLamports.toString(),
      priceImpact: '0',
      slippageBps: 0,
      skipSwap,
      timestamp: Date.now(),
    };
  }

  // Get quote for swap
  const quote = await getJupiterQuote({
    inputMint,
    outputMint,
    amountLamports: requiredAmountLamports.toString(),
  });

  return {
    inputMint: quote.inputMint,
    outputMint: quote.outputMint,
    inputAmount: quote.inAmount,
    outputAmount: quote.outAmount,
    priceImpact: quote.priceImpactPct,
    slippageBps: quote.slippageBps,
    skipSwap: false,
    timestamp: Date.now(),
  };
}

// ============================================================================
// Swap Transaction (if needed in future)
// ============================================================================

/**
 * Build a swap transaction from Jupiter
 * Note: Not needed for current flow (SOL-only)
 */
export async function buildSwapTransaction(args: {
  quote: JupiterQuote;
  userPublicKey: string;
}): Promise<string> {
  const { quote, userPublicKey } = args;

  const response = await fetch('/api/jup/swap-tx', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      quote,
      userPublicKey,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(errorData.error || `Failed to build swap transaction: ${response.statusText}`);
  }

  const data = await response.json();
  return data.transaction; // base64 encoded transaction
}
