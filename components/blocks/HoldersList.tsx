"use client";

import { truncateAddress, formatCompact } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Holder } from "@/lib/providers/types";

interface HoldersListProps {
  holders: Holder[];
  isLoading?: boolean;
}

// Simple deterministic color from address
function getHolderColor(address: string): string {
  const colors = [
    "bg-ink/80",
    "bg-ink/60",
    "bg-ink/40",
    "bg-ink/30",
    "bg-ink/20",
  ];
  const hash = address.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

export function HoldersList({ holders, isLoading }: HoldersListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="text-sm font-medium text-muted">Top Holders</div>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="skeleton w-8 h-8 rounded-full" />
            <div className="flex-1">
              <div className="skeleton h-4 w-24 rounded mb-1" />
              <div className="skeleton h-3 w-32 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!holders.length) {
    return (
      <div className="text-center text-muted text-sm py-4">
        Holder data unavailable
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="text-sm font-medium text-muted">Top Holders</div>

      {holders.map((holder, index) => (
        <div
          key={holder.address}
          className="flex items-center gap-3 py-2 border-b border-hairline last:border-0"
        >
          {/* Rank indicator */}
          <div
            className={cn(
              "w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono",
              getHolderColor(holder.address),
              index < 3 ? "text-paper" : "text-ink"
            )}
          >
            {index + 1}
          </div>

          {/* Address and amount */}
          <div className="flex-1 min-w-0">
            <div className="font-mono text-sm truncate">
              {truncateAddress(holder.address, 6)}
            </div>
            <div className="text-xs text-muted">
              {formatCompact(holder.amount)} tokens
              {holder.pct && (
                <span className="ml-2 font-mono">({holder.pct.toFixed(2)}%)</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}


