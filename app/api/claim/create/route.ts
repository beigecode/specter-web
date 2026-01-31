/**
 * POST /api/claim/create
 * 
 * Create a new claim. Does NOT require wallet connection.
 * The claim is created in CREATED status and needs to be funded separately.
 */

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/src/lib/db';
import { nanoid } from 'nanoid';

interface CreateClaimBody {
  amountLamports: string;
  creatorPubkey: string;
  expiresInDays?: number;
}

export async function POST(request: NextRequest) {
  try {
    const body: CreateClaimBody = await request.json();

    // Validate required fields
    if (!body.amountLamports || !body.creatorPubkey) {
      return NextResponse.json(
        { error: 'Missing required fields: amountLamports, creatorPubkey' },
        { status: 400 }
      );
    }

    // Validate amount
    const amount = BigInt(body.amountLamports);
    if (amount <= BigInt(0)) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      );
    }

    // Calculate expiration (default 7 days)
    const expiresInDays = body.expiresInDays || 7;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + expiresInDays);

    // Create claim
    const claim = await prisma.claim.create({
      data: {
        amountLamports: body.amountLamports,
        creatorPubkey: body.creatorPubkey,
        expiresAt,
        status: 'CREATED',
      },
    });

    // Generate claim URL
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'https://bigspecter.vercel.app';
    const claimUrl = `${baseUrl}/claim/${claim.id}`;

    return NextResponse.json({
      success: true,
      claim,
      claimUrl,
    });
  } catch (error) {
    console.error('Error creating claim:', error);
    
    // Provide helpful error messages for common issues
    let errorMessage = 'Unknown error';
    if (error instanceof Error) {
      errorMessage = error.message;
      
      // Check for common database connection issues
      if (errorMessage.includes('unsupported startup parameter: search_path')) {
        errorMessage = 'Database connection error: Remove ?schema=specter from DATABASE_URL when using connection pooler (port 6543)';
      } else if (errorMessage.includes('ECONNREFUSED') || errorMessage.includes('connection')) {
        errorMessage = 'Database connection refused. Check DATABASE_URL environment variable.';
      } else if (errorMessage.includes('does not exist') && errorMessage.includes('relation')) {
        errorMessage = 'Database table not found. Run: npx prisma db push';
      }
    }
    
    return NextResponse.json(
      { error: `Failed to create claim: ${errorMessage}` },
      { status: 500 }
    );
  }
}
