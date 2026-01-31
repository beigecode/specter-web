-- CreateSchema: specter
-- This migration creates the 'specter' schema and all tables within it
-- All Specter-related tables live in this schema, NOT in public

-- Create the specter schema
CREATE SCHEMA IF NOT EXISTS specter;

-- Grant usage to service_role (Supabase service role)
GRANT USAGE ON SCHEMA specter TO service_role;
GRANT ALL ON ALL TABLES IN SCHEMA specter TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA specter TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA specter GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA specter GRANT ALL ON SEQUENCES TO service_role;

-- Grant usage to authenticated (Supabase authenticated users)
GRANT USAGE ON SCHEMA specter TO authenticated;
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA specter TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA specter GRANT SELECT, INSERT, UPDATE ON TABLES TO authenticated;

-- CreateEnum: ClaimStatus
CREATE TYPE specter."ClaimStatus" AS ENUM ('CREATED', 'FUNDED', 'CLAIMED', 'EXPIRED');

-- CreateTable: Claim
CREATE TABLE specter."Claim" (
    "id" TEXT NOT NULL,
    "amountLamports" TEXT NOT NULL,
    "status" specter."ClaimStatus" NOT NULL DEFAULT 'CREATED',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fundedAt" TIMESTAMP(3),
    "claimedAt" TIMESTAMP(3),
    "claimantXId" TEXT,
    "claimantPubkey" TEXT,
    "claimTxSig" TEXT,
    "shieldTxSig" TEXT,
    "creatorPubkey" TEXT NOT NULL,
    "escrowPubkey" TEXT,
    "fundingTxSig" TEXT,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ClaimVerification
CREATE TABLE specter."ClaimVerification" (
    "id" TEXT NOT NULL,
    "claimId" TEXT NOT NULL,
    "oauthState" TEXT NOT NULL,
    "oauthVerifier" TEXT,
    "xUserId" TEXT,
    "xHandle" TEXT,
    "nonce" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),

    CONSTRAINT "ClaimVerification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: Claim.status
CREATE INDEX "Claim_status_idx" ON specter."Claim"("status");

-- CreateIndex: Claim.creatorPubkey
CREATE INDEX "Claim_creatorPubkey_idx" ON specter."Claim"("creatorPubkey");

-- CreateIndex: Claim.claimantXId
CREATE INDEX "Claim_claimantXId_idx" ON specter."Claim"("claimantXId");

-- CreateIndex: ClaimVerification.claimId
CREATE INDEX "ClaimVerification_claimId_idx" ON specter."ClaimVerification"("claimId");

-- CreateIndex: ClaimVerification.oauthState (unique)
CREATE UNIQUE INDEX "ClaimVerification_oauthState_key" ON specter."ClaimVerification"("oauthState");

-- CreateIndex: ClaimVerification.oauthState
CREATE INDEX "ClaimVerification_oauthState_idx" ON specter."ClaimVerification"("oauthState");
