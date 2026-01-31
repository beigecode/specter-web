/**
 * POST /api/claim/[id]/verify
 * 
 * Start X verification for a claim. Creates a verification session
 * with a nonce that must be signed by the Specter wallet.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/lib/db';
import { randomBytes } from 'crypto';

interface Params {
  params: {
    id: string;
  };
}

export async function POST(request: NextRequest, { params }: Params) {
  try {
    const { id: claimId } = params;

    if (!claimId) {
      return NextResponse.json(
        { error: 'Claim ID is required' },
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

    if (claim.status === 'EXPIRED' || new Date() > claim.expiresAt) {
      return NextResponse.json(
        { error: 'Claim has expired' },
        { status: 400 }
      );
    }

    // Generate nonce and OAuth state
    const nonce = randomBytes(16).toString('hex');
    const oauthState = randomBytes(32).toString('hex');
    const oauthVerifier = randomBytes(32).toString('base64url'); // For PKCE

    // Set verification expiry (10 minutes)
    const expiresAt = new Date();
    expiresAt.setMinutes(expiresAt.getMinutes() + 10);

    // Create verification session
    const verification = await prisma.claimVerification.create({
      data: {
        claimId,
        oauthState,
        oauthVerifier,
        nonce,
        expiresAt,
      },
    });

    // Build X OAuth URL
    // In production, this would redirect to Twitter OAuth
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://bigspecter.vercel.app';
    const callbackUrl = `${baseUrl}/api/claim/${claimId}/oauth/callback`;
    
    // Twitter OAuth 2.0 URL (placeholder - needs real client ID in production)
    const xOAuthUrl = `https://twitter.com/i/oauth2/authorize?` +
      `response_type=code&` +
      `client_id=${process.env.TWITTER_CLIENT_ID || 'placeholder'}&` +
      `redirect_uri=${encodeURIComponent(callbackUrl)}&` +
      `scope=users.read%20tweet.read&` +
      `state=${oauthState}&` +
      `code_challenge=${oauthVerifier}&` +
      `code_challenge_method=plain`;

    return NextResponse.json({
      success: true,
      verificationId: verification.id,
      nonce,
      xOAuthUrl,
      expiresAt,
    });
  } catch (error) {
    console.error('Error starting verification:', error);
    return NextResponse.json(
      { error: 'Failed to start verification' },
      { status: 500 }
    );
  }
}
