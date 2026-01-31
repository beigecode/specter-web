"use client";

import { formatPrice, formatChange, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown } from "lucide-react";

interface PriceCardProps {
  price: number;
  change24h: number;
  updatedAt?: string;
  listingProgress?: number;
  isLoading?: boolean;
}

export function PriceCard({
  price,
  change24h,
  updatedAt,
  listingProgress,
  isLoading,
}: PriceCardProps) {
  const isPositive = change24h >= 0;
  const formattedChange = formatChange(change24h);

  if (isLoading) {
    return (
      <div className="p-4 border border-hairline rounded-lg">
        <div className="space-y-3">
          <div className="skeleton h-4 w-32 rounded" />
          <div className="skeleton h-12 w-48 rounded" />
          <div className="skeleton h-4 w-24 rounded" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 border border-hairline rounded-lg">
      {/* Header row */}
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-muted font-medium uppercase tracking-wider">
          Current Price (1 ∞8)
        </span>
        <button className="text-xs text-muted hover:text-ink transition-colors flex items-center gap-1">
          <span className="w-3 h-3 rounded-full border border-muted flex items-center justify-center text-[8px]">
            i
          </span>
          Detail
        </button>
      </div>

      {/* Price */}
      <div className="font-mono text-4xl font-semibold tracking-tight mb-2">
        {formatPrice(price)}
      </div>

      {/* Change badge */}
      <div className="flex items-center gap-2 mb-3">
        {/* Pattern indicator */}
        <div
          className={cn(
            "w-1.5 h-5 rounded-sm",
            isPositive ? "pattern-up bg-ink/20" : "pattern-down bg-ink/20"
          )}
        />
        <div
          className={cn(
            "flex items-center gap-1.5 text-sm font-mono font-medium",
            isPositive ? "text-ink" : "text-muted"
          )}
        >
          {isPositive ? (
            <TrendingUp className="w-4 h-4" />
          ) : (
            <TrendingDown className="w-4 h-4" />
          )}
          {formattedChange}
        </div>
      </div>

      {/* Listing progress (optional) */}
      {typeof listingProgress === "number" && (
        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-muted">Listing Progress</span>
            <span className="font-mono">{listingProgress.toFixed(1)}%</span>
          </div>
          <div className="h-1.5 bg-hairline rounded-full overflow-hidden">
            <div
              className="h-full bg-ink transition-all duration-500"
              style={{ width: `${Math.min(100, listingProgress)}%` }}
            />
          </div>
        </div>
      )}

      {/* Last updated */}
      {updatedAt && (
        <div className="text-xs text-muted">
          Last Updated: {formatRelativeTime(new Date(updatedAt))}
        </div>
      )}
    </div>
  );
}

