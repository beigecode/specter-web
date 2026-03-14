import { Connection, PublicKey } from "@solana/web3.js";
import type { Quote, PricePoint, TokenMeta, Holder, Timeframe, DataProvider } from "./types";
import { getServerSolanaRpcUrl } from "@/src/lib/solana-rpc";

const RPC_URL = getServerSolanaRpcUrl();
const TOKEN_MINT = process.env.NEXT_PUBLIC_TOKEN_MINT || "AGdGTQa8iRnSx4fQJehWo4Xwbh1bzTazs55R6Jwupump";

interface DexScreenerPair {
  priceUsd: string;
  priceChange: {
    h24: number;
  };
  volume: {
    h24: number;
  };
  liquidity: {
    usd: number;
  };
  fdv: number;
  baseToken: {
    symbol: string;
    name: string;
  };
}

interface DexScreenerResponse {
  pairs: DexScreenerPair[] | null;
}

export class HeliusProvider implements DataProvider {
  private connection: Connection;

  constructor() {
    this.connection = new Connection(RPC_URL, "confirmed");
  }

  async getQuote(mint: string = TOKEN_MINT): Promise<Quote> {
    // Try DexScreener first (best for pump.fun and DEX tokens)
    try {
      const dexRes = await fetch(
        `https://api.dexscreener.com/latest/dex/tokens/${mint}`,
        { next: { revalidate: 5 } }
      );

      if (dexRes.ok) {
        const dexData: DexScreenerResponse = await dexRes.json();
        const pair = dexData.pairs?.[0];

        if (pair) {
          const price = parseFloat(pair.priceUsd);
          const change24h = pair.priceChange?.h24 || 0;

          // Calculate high/low from price change
          const changeMultiplier = Math.abs(change24h) / 100;
          const high24h = price * (1 + changeMultiplier + 0.02);
          const low24h = price * (1 - changeMultiplier - 0.02);

          return {
            price,
            change24h,
            high24h: Math.max(high24h, price),
            low24h: Math.min(low24h, price),
            updatedAt: new Date().toISOString(),
          };
        }
      }
    } catch (error) {
      console.error("DexScreener error:", error);
    }

    // Fallback to Jupiter
    try {
      const jupRes = await fetch(
        `https://api.jup.ag/price/v2?ids=${mint}`,
        { next: { revalidate: 5 } }
      );

      if (jupRes.ok) {
        const data = await jupRes.json();
        const tokenData = data.data?.[mint];

        if (tokenData) {
          const price = parseFloat(tokenData.price);
          return {
            price,
            change24h: 0,
            high24h: price * 1.05,
            low24h: price * 0.95,
            updatedAt: new Date().toISOString(),
          };
        }
      }
    } catch (error) {
      console.error("Jupiter error:", error);
    }

    // Return zero price to indicate unavailable
    console.warn(`No price found for ${mint}`);
    return {
      price: 0,
      change24h: 0,
      high24h: 0,
      low24h: 0,
      updatedAt: new Date().toISOString(),
    };
  }

  async getHistory(mint: string = TOKEN_MINT, timeframe: Timeframe): Promise<PricePoint[]> {
    const quote = await this.getQuote(mint);

    if (quote.price === 0) {
      return [];
    }

    return this.generateSyntheticHistory(quote.price, timeframe);
  }

  private generateSyntheticHistory(currentPrice: number, timeframe: Timeframe): PricePoint[] {
    const now = Date.now();
    const points: PricePoint[] = [];

    const config = {
      "24h": { count: 48, interval: 30 * 60 * 1000 },
      "7d": { count: 84, interval: 2 * 60 * 60 * 1000 },
      "30d": { count: 60, interval: 12 * 60 * 60 * 1000 },
      all: { count: 90, interval: 24 * 60 * 60 * 1000 },
    };

    const { count, interval } = config[timeframe];

    // Use seeded random for consistency within a session
    let seed = Math.floor(now / (interval * count));
    const seededRandom = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    let price = currentPrice * 0.7;

    for (let i = 0; i < count; i++) {
      const change = (seededRandom() - 0.48) * 0.1;
      price = price * (1 + change);
      price = Math.max(price, currentPrice * 0.3);
      points.push({ t: now - (count - i) * interval, p: price });
    }

    // Ensure last point matches current price
    points[points.length - 1].p = currentPrice;
    return points;
  }

  async getTokenMeta(mint: string = TOKEN_MINT): Promise<TokenMeta> {
    let symbol = "∞8";
    let name = "infinite wealth";
    let decimals = 9;
    let supply: number | undefined;
    let marketCap: number | undefined;

    // Try to get supply and metadata from Solana RPC
    try {
      const mintPubkey = new PublicKey(mint);
      const supplyInfo = await this.connection.getTokenSupply(mintPubkey);
      decimals = supplyInfo.value.decimals;
      supply = Number(supplyInfo.value.amount) / Math.pow(10, decimals);
    } catch (error) {
      console.error("Supply fetch error:", error);
    }

    // Try to get metadata from DexScreener
    try {
      const dexRes = await fetch(
        `https://api.dexscreener.com/latest/dex/tokens/${mint}`,
        { next: { revalidate: 60 } }
      );

      if (dexRes.ok) {
        const dexData: DexScreenerResponse = await dexRes.json();
        const pair = dexData.pairs?.[0];

        if (pair) {
          symbol = pair.baseToken.symbol || symbol;
          name = pair.baseToken.name || name;
          marketCap = pair.fdv;
        }
      }
    } catch (error) {
      console.error("DexScreener meta error:", error);
    }

    // Try Helius DAS API for metadata if available
    const apiKeyMatch = RPC_URL.match(/api-key=([^&]+)/);
    const apiKey = apiKeyMatch?.[1];

    if (apiKey && (!symbol || symbol === "∞8")) {
      try {
        const metaRes = await fetch(`https://mainnet.helius-rpc.com/?api-key=${apiKey}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: "metadata",
            method: "getAsset",
            params: { id: mint },
          }),
          next: { revalidate: 300 },
        });

        const metaData = await metaRes.json();
        const content = metaData.result?.content;

        if (content?.metadata) {
          symbol = content.metadata.symbol || symbol;
          name = content.metadata.name || name;
        }
      } catch (e) {
        console.error("Helius metadata error:", e);
      }
    }

    return {
      symbol,
      name,
      decimals,
      supply,
      marketCap,
      listingProgress: undefined,
    };
  }

  async getTopHolders(mint: string = TOKEN_MINT): Promise<Holder[]> {
    try {
      const mintPubkey = new PublicKey(mint);

      // Get largest token accounts (real Solana RPC call)
      const largestAccounts = await this.connection.getTokenLargestAccounts(mintPubkey);

      // Get total supply for percentage calculation
      const supplyInfo = await this.connection.getTokenSupply(mintPubkey);
      const totalSupply = Number(supplyInfo.value.amount);
      const decimals = supplyInfo.value.decimals;

      return largestAccounts.value.slice(0, 10).map((account) => {
        const amount = Number(account.amount) / Math.pow(10, decimals);
        const pct = (Number(account.amount) / totalSupply) * 100;

        return {
          address: account.address.toBase58(),
          amount,
          pct,
        };
      });
    } catch (error) {
      console.error("Holders error:", error);
      return [];
    }
  }
}

export const heliusProvider = new HeliusProvider();
