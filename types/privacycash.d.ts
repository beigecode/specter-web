/**
 * Type declarations for Privacy Cash SDK
 * This file provides minimal type information to satisfy TypeScript
 * The actual module is loaded at runtime from node_modules
 */

declare module 'privacycash' {
  import { PublicKey } from '@solana/web3.js';

  export interface PrivacyCashConfig {
    RPC_url: string;
    owner: Uint8Array | unknown;
    enableDebug?: boolean;
  }

  export interface DepositParams {
    lamports: number;
  }

  export interface DepositResult {
    signature?: string;
    tx?: string;
    commitment?: string;
    noteIndex?: number;
    notes?: Array<{
      commitment?: string;
      index?: number;
    }>;
  }

  export interface WithdrawParams {
    lamports: number;
    recipientAddress?: string;
    referrer?: string;
  }

  export interface WithdrawResult {
    signature?: string;
    tx?: string;
    isPartial?: boolean;
  }

  export interface BalanceResult {
    lamports?: number;
  }

  export class PrivacyCash {
    constructor(config: PrivacyCashConfig);
    deposit(params: DepositParams): Promise<DepositResult>;
    withdraw(params: WithdrawParams): Promise<WithdrawResult>;
    getPrivateBalance(): Promise<number | BalanceResult>;
  }
}
