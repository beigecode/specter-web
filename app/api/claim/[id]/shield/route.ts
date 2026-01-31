/**
 * POST /api/claim/[id]/shield
 * 
 * Record the shield transaction for a claim.
 * Called after auto-shield completes.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/lib/db';

interface Params {
  params: {
    id: string;
  };
}

interface ShieldBody {
  shieldTxSig: string;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: claimId } = params;
    const body: ShieldBody = await request.json();

    if (!body.shieldTxSig) {
      return NextResponse.json(
        { error: 'Missing shield transaction signature' },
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

    if (claim.status !== 'CLAIMED') {
      return NextResponse.json(
        { error: 'Claim must be in CLAIMED status to record shield' },
        { status: 400 }
      );
    }

    // Update claim with shield transaction
    const updatedClaim = await prisma.claim.update({
      where: { id: claimId },
      data: { shieldTxSig: body.shieldTxSig },
    });

    return NextResponse.json({
      success: true,
      claim: updatedClaim,
    });
  } catch (error) {
    console.error('Error recording shield:', error);
    return NextResponse.json(
      { error: 'Failed to record shield' },
      { status: 500 }
    );
  }
}
