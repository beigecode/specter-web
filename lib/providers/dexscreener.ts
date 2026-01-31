import type { Quote, PricePoint, TokenMeta, Holder, Timeframe, DataProvider } from "./types";

const BASE_URL = "https://api.dexscreener.com";

// Default token for 114514
const DEFAULT_MINT = "114514coin111111111111111111111111111111111";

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

export class DexScreenerProvider implements DataProvider {
  async getQuote(mint: string = DEFAULT_MINT): Promise<Quote> {
    try {
      const res = await fetch(`${BASE_URL}/latest/dex/tokens/${mint}`, {
        next: { revalidate: 5 },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch quote");
      }

      const data: DexScreenerResponse = await res.json();
      const pair = data.pairs?.[0];

      if (!pair) {
        // Return mock data for demo
        return this.getMockQuote();
      }

      const price = parseFloat(pair.priceUsd);

      return {
        price,
        change24h: pair.priceChange.h24,
        high24h: price * 1.05, // Estimate
        low24h: price * 0.95, // Estimate
        updatedAt: new Date().toISOString(),
      };
    } catch {
      return this.getMockQuote();
    }
  }

  private getMockQuote(): Quote {
    // Realistic mock for 114514 meme coin
    return {
      price: 0.000006,
      change24h: 0.0,
      high24h: 0.000008,
      low24h: 0.000005,
      updatedAt: new Date().toISOString(),
    };
  }

  async getHistory(mint: string = DEFAULT_MINT, timeframe: Timeframe): Promise<PricePoint[]> {
    // DexScreener doesn't provide historical data easily
    // Generate synthetic data based on current price
    const quote = await this.getQuote(mint);
    return this.generateSyntheticHistory(quote.price, timeframe);
  }

  private generateSyntheticHistory(currentPrice: number, timeframe: Timeframe): PricePoint[] {
    const now = Date.now();
    const points: PricePoint[] = [];

    const config = {
      "24h": { count: 48, interval: 30 * 60 * 1000 }, // 30min intervals
      "7d": { count: 84, interval: 2 * 60 * 60 * 1000 }, // 2hr intervals
      "30d": { count: 60, interval: 12 * 60 * 60 * 1000 }, // 12hr intervals
      all: { count: 90, interval: 24 * 60 * 60 * 1000 }, // daily
    };

    const { count, interval } = config[timeframe];

    // Generate random walk
    let price = currentPrice * 0.7; // Start lower

    for (let i = 0; i < count; i++) {
      // Random walk with slight upward bias
      const change = (Math.random() - 0.48) * 0.1;
      price = price * (1 + change);
      price = Math.max(price, currentPrice * 0.3); // Floor

      points.push({
        t: now - (count - i) * interval,
        p: price,
      });
    }

    // Ensure last point is current price
    points[points.length - 1].p = currentPrice;

    return points;
  }

  async getTokenMeta(mint: string = DEFAULT_MINT): Promise<TokenMeta> {
    try {
      const res = await fetch(`${BASE_URL}/latest/dex/tokens/${mint}`, {
        next: { revalidate: 60 },
      });

      if (!res.ok) {
        throw new Error("Failed to fetch token meta");
      }

      const data: DexScreenerResponse = await res.json();
      const pair = data.pairs?.[0];

      if (!pair) {
        return this.getMockTokenMeta();
      }

      return {
        symbol: pair.baseToken.symbol,
        name: pair.baseToken.name,
        decimals: 9,
        supply: 999942067071127,
        marketCap: pair.fdv,
        listingProgress: 26, // Mock progress
      };
    } catch {
      return this.getMockTokenMeta();
    }
  }

  private getMockTokenMeta(): TokenMeta {
    return {
      symbol: "114514",
      name: "114514 Coin",
      decimals: 9,
      supply: 999942067071127,
      marketCap: 5868.66,
      listingProgress: 26,
    };
  }

  async getTopHolders(_mint: string = DEFAULT_MINT): Promise<Holder[]> {
    // Would need Solana RPC for real data
    // Return mock holders for demo
    return [
      { address: "8e263FLo....", amount: 793718844.89, pct: 79.37 },
      { address: "AmXsa2m....", amount: 53463155.74, pct: 5.35 },
      { address: "HgRrxaQj...", amount: 39228944.07, pct: 3.92 },
      { address: "FVMyxYm...", amount: 36290382.33, pct: 3.63 },
      { address: "DDJzxxz...", amount: 35917747.44, pct: 3.59 },
    ];
  }
}

// Singleton instance
export const dexScreenerProvider = new DexScreenerProvider();


