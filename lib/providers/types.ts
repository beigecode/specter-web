export interface Quote {
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  updatedAt: string;
}

export interface PricePoint {
  t: number; // timestamp
  p: number; // price
}

export interface TokenMeta {
  symbol: string;
  name: string;
  decimals: number;
  supply?: number;
  marketCap?: number;
  listingProgress?: number; // 0-100
}

export interface Holder {
  address: string;
  amount: number;
  pct?: number;
}

export type Timeframe = "24h" | "7d" | "30d" | "all";

export interface DataProvider {
  getQuote(mint: string): Promise<Quote>;
  getHistory(mint: string, timeframe: Timeframe): Promise<PricePoint[]>;
  getTokenMeta(mint: string): Promise<TokenMeta>;
  getTopHolders(mint: string): Promise<Holder[]>;
}


