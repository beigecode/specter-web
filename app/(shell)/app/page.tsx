"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { PriceCard } from "@/components/blocks/PriceCard";
import { TimeframeTabs } from "@/components/blocks/TimeframeTabs";
import { PriceChart } from "@/components/blocks/PriceChart";
import { HighLowBar } from "@/components/blocks/HighLowBar";
import { CoinDetails } from "@/components/blocks/CoinDetails";
import { HoldersList } from "@/components/blocks/HoldersList";
import type { Quote, PricePoint, TokenMeta, Holder, Timeframe } from "@/lib/providers/types";
import { Share2, Copy } from "lucide-react";

export default function DashboardPage() {
  const [timeframe, setTimeframe] = useState<Timeframe>("30d");

  // Fetch quote (poll every 5s)
  const { data: quote, isLoading: quoteLoading } = useQuery<Quote>({
    queryKey: ["quote"],
    queryFn: () => fetch("/api/quote").then((r) => r.json()),
    refetchInterval: 5000,
  });

  // Fetch history
  const { data: history, isLoading: historyLoading } = useQuery<PricePoint[]>({
    queryKey: ["history", timeframe],
    queryFn: () =>
      fetch(`/api/history?timeframe=${timeframe}`).then((r) => r.json()),
  });

  // Fetch holders + meta
  const { data: holdersData, isLoading: holdersLoading } = useQuery<{
    holders: Holder[];
    meta: TokenMeta;
  }>({
    queryKey: ["holders"],
    queryFn: () => fetch("/api/holders").then((r) => r.json()),
    staleTime: 60000,
  });

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "∞8 infinite wealth",
          text: `∞8 is at ${quote?.price || "..."} — path to infinite wealth!`,
          url: window.location.href,
        });
      } catch {
        // User cancelled or error
      }
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      // Could add toast notification here
    } catch {
      // Fallback
    }
  };

  return (
    <div className="space-y-4">
      {/* Price card */}
      <PriceCard
        price={quote?.price || 0}
        change24h={quote?.change24h || 0}
        updatedAt={quote?.updatedAt}
        listingProgress={holdersData?.meta?.listingProgress}
        isLoading={quoteLoading}
      />

      {/* Timeframe tabs */}
      <TimeframeTabs value={timeframe} onChange={setTimeframe} />

      {/* Chart */}
      <div className="border border-hairline rounded-lg p-3">
        <PriceChart data={history || []} isLoading={historyLoading} />

        {/* High/Low bar */}
        {quote && (
          <HighLowBar
            high={quote.high24h}
            low={quote.low24h}
            current={quote.price}
          />
        )}

        {/* Detail button */}
        <div className="flex justify-end pt-2 border-t border-hairline">
          <button className="text-xs text-muted hover:text-ink transition-colors flex items-center gap-1">
            <span className="w-3 h-3 rounded-full border border-muted flex items-center justify-center text-[8px]">
              i
            </span>
            Detail
          </button>
        </div>
      </div>

      {/* Coin details accordion */}
      <CoinDetails meta={holdersData?.meta || null} isLoading={holdersLoading} />

      {/* Top holders */}
      <div className="border border-hairline rounded-lg p-4">
        <HoldersList
          holders={holdersData?.holders || []}
          isLoading={holdersLoading}
        />
      </div>

      {/* Share actions */}
      <div className="flex items-center gap-2 pt-4">
        <button
          onClick={handleShare}
          className="flex-1 flex items-center justify-center gap-2 py-3 border border-hairline rounded-lg text-sm font-medium hover:bg-ink/[0.02] transition-colors"
        >
          <Share2 className="w-4 h-4" />
          Share
        </button>
        <button
          onClick={handleCopy}
          className="flex-1 flex items-center justify-center gap-2 py-3 border border-hairline rounded-lg text-sm font-medium hover:bg-ink/[0.02] transition-colors"
        >
          <Copy className="w-4 h-4" />
          Copy Link
        </button>
      </div>
    </div>
  );
}

