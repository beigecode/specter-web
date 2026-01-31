"use client";

import { useState, useEffect, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { UpDownButtons } from "@/components/game/UpDownButtons";
import { PredictionCard } from "@/components/game/PredictionCard";
import { ResultReceipt } from "@/components/game/ResultReceipt";
import { formatPrice } from "@/lib/format";
import {
  getActiveRound,
  getStats,
  startRound,
  settleRound,
  clearActiveRound,
  getTimeRemaining,
  shouldSettle,
  calculateWinRate,
  type Direction,
  type PredictionRound,
} from "@/lib/gameEngine";
import type { Quote } from "@/lib/providers/types";
import { HelpCircle, Trophy, Target } from "lucide-react";

export default function GamePage() {
  const [activeRound, setActiveRound] = useState<PredictionRound | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [showResult, setShowResult] = useState(false);
  const [lastResult, setLastResult] = useState<{
    round: PredictionRound;
    pointsDelta: number;
  } | null>(null);

  // Fetch quote
  const { data: quote } = useQuery<Quote>({
    queryKey: ["quote"],
    queryFn: () => fetch("/api/quote").then((r) => r.json()),
    refetchInterval: 5000,
  });

  const stats = getStats();

  // Load active round on mount
  useEffect(() => {
    const round = getActiveRound();
    if (round && !round.settled) {
      setActiveRound(round);
    }
  }, []);

  // Timer countdown
  useEffect(() => {
    if (!activeRound || activeRound.settled) return;

    const interval = setInterval(() => {
      const remaining = getTimeRemaining();
      setTimeRemaining(remaining);

      // Check if should settle
      if (shouldSettle() && quote) {
        const result = settleRound(quote.price);
        setLastResult(result);
        setActiveRound(result.round);
        setShowResult(true);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeRound, quote]);

  const handleSelectDirection = useCallback(
    (direction: Direction) => {
      if (!quote || activeRound) return;

      const round = startRound(direction, quote.price);
      setActiveRound(round);
      setTimeRemaining(getTimeRemaining());
    },
    [quote, activeRound]
  );

  const handleCloseResult = useCallback(() => {
    setShowResult(false);
    clearActiveRound();
    setActiveRound(null);
    setLastResult(null);
  }, []);

  const hasActiveRound = activeRound && !activeRound.settled;

  return (
    <div className="space-y-6">
      {/* Header with stats */}
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-semibold">Prediction Game</h1>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] text-muted uppercase tracking-wider">
              Points
            </div>
            <div className="font-mono font-semibold">{stats.points}</div>
          </div>
        </div>
      </div>

      {/* Game area */}
      {hasActiveRound ? (
        // Active prediction
        <PredictionCard
          direction={activeRound.direction}
          timeRemaining={timeRemaining}
          startPrice={activeRound.startPrice}
          currentPrice={quote?.price || activeRound.startPrice}
        />
      ) : (
        // Make prediction
        <div className="space-y-6">
          {/* Info card */}
          <div className="border border-hairline rounded-lg p-4 flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-ink/5 flex items-center justify-center flex-shrink-0">
              <Target className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-medium mb-1">
                Try predicting the price in 15 minutes!
              </h3>
              <p className="text-sm text-muted">
                Bet all your assets. If correct, it doubles; if incorrect, it
                halves.
              </p>
            </div>
          </div>

          {/* Current price */}
          <div className="text-center py-6 border border-hairline rounded-lg">
            <div className="text-xs text-muted mb-1">
              Current Price (1 ∞8)
            </div>
            <div className="font-mono text-4xl font-semibold">
              {quote ? formatPrice(quote.price) : "Loading..."}
            </div>
          </div>

          {/* UP/DOWN buttons */}
          <UpDownButtons
            onSelect={handleSelectDirection}
            disabled={!quote}
            selected={null}
          />

          {/* Virtual points disclaimer */}
          <div className="flex items-center justify-center gap-2 text-xs text-muted">
            <HelpCircle className="w-3 h-3" />
            <span>What are virtual points?</span>
          </div>
        </div>
      )}

      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3 pt-4 border-t border-hairline">
        <div className="text-center">
          <div className="text-[10px] text-muted uppercase tracking-wider mb-1">
            Today&apos;s Corrects
          </div>
          <div className="font-mono text-lg font-semibold">
            {stats.todayCorrects}
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] text-muted uppercase tracking-wider mb-1">
            Win Rate
          </div>
          <div className="font-mono text-lg font-semibold">
            {calculateWinRate(stats).toFixed(1)}%
          </div>
        </div>
        <div className="text-center">
          <div className="text-[10px] text-muted uppercase tracking-wider mb-1">
            Total
          </div>
          <div className="font-mono text-lg font-semibold">
            {stats.wins + stats.losses}
          </div>
        </div>
      </div>

      {/* About trading accordion */}
      <details className="border border-hairline rounded-lg">
        <summary className="px-4 py-3 cursor-pointer hover:bg-ink/[0.02] transition-colors">
          <span className="font-medium">About Trading</span>
        </summary>
        <div className="px-4 pb-4 text-sm text-muted space-y-2">
          <p>
            This is a prediction game using virtual points only. No real
            cryptocurrency is involved.
          </p>
          <p>
            Make a prediction on whether the price will go UP or DOWN in the
            next 15 minutes. If you&apos;re correct, you earn points. If not,
            you lose points.
          </p>
          <p className="font-medium text-ink">
            This is for entertainment purposes only.
          </p>
        </div>
      </details>

      {/* Result receipt modal */}
      <ResultReceipt
        isOpen={showResult}
        onClose={handleCloseResult}
        round={lastResult?.round || null}
        pointsDelta={lastResult?.pointsDelta || 0}
      />
    </div>
  );
}

