/**
 * POST /api/claim/[id]/fund
 * 
 * Record that a claim has been funded (after transaction confirmation).
 * Called by the creator after they've sent funds to escrow.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/lib/db';

interface Params {
  params: {
    id: string;
  };
}

interface FundBody {
  fundingTxSig: string;
  escrowPubkey?: string;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: claimId } = params;
    const body: FundBody = await request.json();

    if (!body.fundingTxSig) {
      return NextResponse.json(
        { error: 'Missing funding transaction signature' },
        { status: 400 }
      );
    }

    // Fetch claim
    const claim = await prisma.claim.findUnique({
      where: { id: claimId },
    });

    if (!claim) {
      return NextResponse.json(
        { error: 'Claim not found' },
        { status: 404 }
      );
    }

    if (claim.status !== 'CREATED') {
      return NextResponse.json(
        { error: `Claim cannot be funded in status: ${claim.status}` },
        { status: 400 }
      );
    }

    // TODO: Verify the transaction on-chain
    // This would:
    // 1. Fetch transaction details from Solana
    // 2. Verify the amount matches
    // 3. Verify the destination is correct (escrow)
    // For now, we trust the client (in production, verify on-chain)

    // Update claim to FUNDED
    const updatedClaim = await prisma.claim.update({
      where: { id: claimId },
      data: {
        status: 'FUNDED',
        fundedAt: new Date(),
        fundingTxSig: body.fundingTxSig,
        escrowPubkey: body.escrowPubkey,
      },
    });

    return NextResponse.json({
      success: true,
      claim: updatedClaim,
    });
  } catch (error) {
    console.error('Error funding claim:', error);
    return NextResponse.json(
      { error: 'Failed to fund claim' },
      { status: 500 }
    );
  }
}
