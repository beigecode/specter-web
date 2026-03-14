export const SOLANA_RPC_PROXY_PATH = '/api/solana-rpc';
export const DEFAULT_PUBLIC_SOLANA_WS = 'wss://api.mainnet-beta.solana.com';

function getAppBaseUrl(): string {
  const publicBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  if (publicBaseUrl) {
    return publicBaseUrl;
  }

  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  return 'http://localhost:3000';
}

export function getServerSolanaRpcUrl(): string {
  const rpcUrl = process.env.SOLANA_RPC;

  if (!rpcUrl) {
    throw new Error('SOLANA_RPC is required');
  }

  return rpcUrl;
}

export function getClientSolanaRpcUrl(): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : getAppBaseUrl();
  return new URL(SOLANA_RPC_PROXY_PATH, origin).toString();
}

export function getClientSolanaWsUrl(): string {
  return process.env.NEXT_PUBLIC_SOLANA_WS || DEFAULT_PUBLIC_SOLANA_WS;
}
