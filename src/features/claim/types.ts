/**
 * Claim System Types
 * 
 * Types for the Specter claim-based onboarding system.
 */

export type ClaimStatus = 'CREATED' | 'FUNDED' | 'CLAIMED' | 'EXPIRED';

export interface Claim {
  id: string;
  amountLamports: string;
  status: ClaimStatus;
  expiresAt: Date;
  createdAt: Date;
  fundedAt: Date | null;
  claimedAt: Date | null;
  claimantXId: string | null;
  claimantPubkey: string | null;
  claimTxSig: string | null;
  shieldTxSig: string | null;
  creatorPubkey: string;
  escrowPubkey: string | null;
  fundingTxSig: string | null;
}

export interface CreateClaimInput {
  amountLamports: string;
  creatorPubkey: string;
  expiresInDays?: number; // Default: 7 days
}

export interface CreateClaimResponse {
  claim: Claim;
  claimUrl: string;
}

export interface ClaimPublicView {
  id: string;
  amountLamports: string;
  status: ClaimStatus;
  expiresAt: Date;
  createdAt: Date;
  isClaimed: boolean;
  isExpired: boolean;
}

export interface FinalizeClaimInput {
  xUserId: string;
  xHandle: string;
  claimantPubkey: string;
  signedMessage: string; // Base64 encoded signed message
  nonce: string; // Must match the nonce from verification
}

export interface FinalizeClaimResponse {
  claim: Claim;
  claimTxSig: string;
  shieldTxSig: string | null;
}

// Message format for claim verification:
// `SpecterClaim:{claimId}:{xUserId}:{nonce}`
export function formatClaimMessage(claimId: string, xUserId: string, nonce: string): string {
  return `SpecterClaim:${claimId}:${xUserId}:${nonce}`;
}
