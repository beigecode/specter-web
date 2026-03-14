export const DEFAULT_PUBLIC_SOLANA_RPC = 'https://api.mainnet-beta.solana.com';

export function getServerSolanaRpcUrl(): string {
  return process.env.SOLANA_RPC || DEFAULT_PUBLIC_SOLANA_RPC;
}
