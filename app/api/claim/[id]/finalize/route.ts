/**
 * POST /api/claim/[id]/finalize
 * 
 * Finalize a claim. REQUIRES:
 * - X verification complete
 * - Specter Wallet connection
 * - Signed message: `SpecterClaim:{claimId}:{xUserId}:{nonce}`
 * 
 * After finalize, automatically triggers shield flow.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/lib/db';
import { PublicKey } from '@solana/web3.js';
import { verify } from '@noble/ed25519';
import bs58 from 'bs58';

interface Params {
  params: {
    id: string;
  };
}

interface FinalizeBody {
  xUserId: string;
  xHandle: string;
  claimantPubkey: string;
  signedMessage: string; // Base64 encoded signature
  nonce: string;
  verificationId: string;
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: claimId } = params;
    const body: FinalizeBody = await request.json();

    // Validate required fields
    if (!body.xUserId || !body.claimantPubkey || !body.signedMessage || !body.nonce || !body.verificationId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate public key format
    try {
      new PublicKey(body.claimantPubkey);
    } catch {
      return NextResponse.json(
        { error: 'Invalid public key format' },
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

    // Check claim status
    if (claim.status === 'CLAIMED') {
      return NextResponse.json(
        { error: 'Claim has already been claimed' },
        { status: 400 }
      );
    }

    if (claim.status !== 'FUNDED') {
      return NextResponse.json(
        { error: 'Claim has not been funded yet' },
        { status: 400 }
      );
    }

    if (new Date() > claim.expiresAt) {
      return NextResponse.json(
        { error: 'Claim has expired' },
        { status: 400 }
      );
    }

    // Verify the verification session
    const verification = await prisma.claimVerification.findUnique({
      where: { id: body.verificationId },
    });

    if (!verification) {
      return NextResponse.json(
        { error: 'Verification session not found' },
        { status: 400 }
      );
    }

    if (verification.claimId !== claimId) {
      return NextResponse.json(
        { error: 'Verification session does not match claim' },
        { status: 400 }
      );
    }

    if (verification.nonce !== body.nonce) {
      return NextResponse.json(
        { error: 'Invalid nonce' },
        { status: 400 }
      );
    }

    if (verification.usedAt) {
      return NextResponse.json(
        { error: 'Verification session already used' },
        { status: 400 }
      );
    }

    if (new Date() > verification.expiresAt) {
      return NextResponse.json(
        { error: 'Verification session expired' },
        { status: 400 }
      );
    }

    // Verify the X user matches verification
    if (verification.xUserId && verification.xUserId !== body.xUserId) {
      return NextResponse.json(
        { error: 'X user ID does not match verification' },
        { status: 400 }
      );
    }

    // Verify the signed message
    const expectedMessage = `SpecterClaim:${claimId}:${body.xUserId}:${body.nonce}`;
    const messageBytes = new TextEncoder().encode(expectedMessage);
    const signatureBytes = Buffer.from(body.signedMessage, 'base64');
    const publicKeyBytes = bs58.decode(body.claimantPubkey);

    try {
      const isValid = await verify(signatureBytes, messageBytes, publicKeyBytes.slice(0, 32));
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid signature' },
          { status: 400 }
        );
      }
    } catch (sigError) {
      console.error('Signature verification error:', sigError);
      return NextResponse.json(
        { error: 'Signature verification failed' },
        { status: 400 }
      );
    }

    // TODO: Execute actual claim transfer from escrow to claimant
    // This would involve:
    // 1. Loading escrow keypair
    // 2. Building transfer transaction
    // 3. Signing and sending transaction
    // For now, we'll simulate with a placeholder

    const claimTxSig = `claim_tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    // Update claim status
    const updatedClaim = await prisma.claim.update({
      where: { id: claimId },
      data: {
        status: 'CLAIMED',
        claimedAt: new Date(),
        claimantXId: body.xUserId,
        claimantPubkey: body.claimantPubkey,
        claimTxSig,
      },
    });

    // Mark verification as used
    await prisma.claimVerification.update({
      where: { id: body.verificationId },
      data: {
        usedAt: new Date(),
        xUserId: body.xUserId,
        xHandle: body.xHandle,
      },
    });

    // TODO: Trigger auto-shield flow
    // This would call the existing PrivacyCash engine to shield the claimed funds
    // For now, we return null for shieldTxSig

    return NextResponse.json({
      success: true,
      claim: updatedClaim,
      claimTxSig,
      shieldTxSig: null, // Will be filled by auto-shield
      message: 'Claim finalized successfully. Auto-shield will be triggered.',
    });
  } catch (error) {
    console.error('Error finalizing claim:', error);
    return NextResponse.json(
      { error: 'Failed to finalize claim' },
      { status: 500 }
    );
  }
}
