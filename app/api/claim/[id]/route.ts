/**
 * GET /api/claim/[id]
 * 
 * Get claim details. PUBLIC - does NOT require wallet or login.
 * Returns a limited view for security.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/lib/db';

interface Params {
  params: {
    id: string;
  };
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { error: 'Claim ID is required' },
        { status: 400 }
      );
    }

    const claim = await prisma.claim.findUnique({
      where: { id },
      select: {
        id: true,
        amountLamports: true,
        status: true,
        expiresAt: true,
        createdAt: true,
        claimedAt: true,
        // Don't expose: claimantXId, claimantPubkey, creatorPubkey, etc.
      },
    });

    if (!claim) {
      return NextResponse.json(
        { error: 'Claim not found' },
        { status: 404 }
      );
    }

    // Check if expired
    const isExpired = new Date() > claim.expiresAt && claim.status !== 'CLAIMED';
    const isClaimed = claim.status === 'CLAIMED';

    return NextResponse.json({
      success: true,
      claim: {
        ...claim,
        isExpired,
        isClaimed,
      },
    });
  } catch (error) {
    console.error('Error fetching claim:', error);
    return NextResponse.json(
      { error: 'Failed to fetch claim' },
      { status: 500 }
    );
  }
}
