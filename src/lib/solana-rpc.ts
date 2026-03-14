export const SOLANA_RPC_PROXY_PATH = '/api/solana-rpc';

export function getServerSolanaRpcUrl(): string {
  const rpcUrl = process.env.SOLANA_RPC;

  if (!rpcUrl) {
    throw new Error('SOLANA_RPC is required');
  }

  return rpcUrl;
}

export function getClientSolanaRpcUrl(): string {
  if (typeof window === 'undefined') {
    throw new Error('Client Solana RPC URL requested outside the browser');
  }

  return new URL(SOLANA_RPC_PROXY_PATH, window.location.origin).toString();
}
