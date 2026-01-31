"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { formatCompact, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { TokenMeta } from "@/lib/providers/types";

interface CoinDetailsProps {
  meta: TokenMeta | null;
  isLoading?: boolean;
}

export function CoinDetails({ meta, isLoading }: CoinDetailsProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="border border-hairline rounded-lg p-4">
        <div className="skeleton h-5 w-40 rounded" />
      </div>
    );
  }

  if (!meta) {
    return (
      <div className="border border-hairline rounded-lg p-4 text-center text-muted text-sm">
        Token details unavailable
      </div>
    );
  }

  return (
    <div className="border border-hairline rounded-lg overflow-hidden">
      {/* Header (always visible) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between hover:bg-ink/[0.02] transition-colors"
      >
        <span className="font-medium">Coin Details & Holders</span>
        <ChevronDown
          className={cn(
            "w-5 h-5 text-muted transition-transform duration-200",
            isOpen && "rotate-180"
          )}
        />
      </button>

      {/* Expandable content */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-200",
          isOpen ? "max-h-96" : "max-h-0"
        )}
      >
        <div className="px-4 pb-4 space-y-3 border-t border-hairline pt-3">
          {/* Total Supply */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Total Supply</span>
            <span className="font-mono text-sm">
              {meta.supply ? formatCompact(meta.supply) : "—"}
            </span>
          </div>

          {/* Market Cap */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Fully Diluted Market Cap</span>
            <span className="font-mono text-sm">
              {meta.marketCap ? formatPrice(meta.marketCap) : "—"}
            </span>
          </div>

          {/* Symbol */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Symbol</span>
            <span className="font-mono text-sm">{meta.symbol}</span>
          </div>

          {/* Decimals */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted">Decimals</span>
            <span className="font-mono text-sm">{meta.decimals}</span>
          </div>
        </div>
      </div>
    </div>
  );
}


