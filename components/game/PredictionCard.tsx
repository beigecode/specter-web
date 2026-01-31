"use client";

import { TrendingUp, TrendingDown } from "lucide-react";
import { formatTimeRemaining, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Direction } from "@/lib/gameEngine";

interface PredictionCardProps {
  direction: Direction | null;
  timeRemaining: number; // in seconds
  startPrice: number;
  currentPrice: number;
}

export function PredictionCard({
  direction,
  timeRemaining,
  startPrice,
  currentPrice,
}: PredictionCardProps) {
  const formattedTime = formatTimeRemaining(timeRemaining);
  const priceChange = currentPrice - startPrice;
  const isUp = priceChange >= 0;

  return (
    <div className="border border-hairline rounded-lg p-4 space-y-4">
      {/* Prediction direction */}
      <div className="flex items-center justify-center gap-2">
        {direction === "UP" ? (
          <TrendingUp className="w-5 h-5" />
        ) : (
          <TrendingDown className="w-5 h-5" />
        )}
        <span className="text-sm font-medium">
          Your Prediction: <span className="font-semibold">{direction}</span>
        </span>
      </div>

      {/* Timer */}
      <div className="text-center">
        <div className="text-xs text-muted mb-1">Time Remaining</div>
        <div
          className={cn(
            "font-mono text-5xl font-semibold tracking-tight",
            timeRemaining <= 60 && "animate-pulse"
          )}
        >
          {formattedTime}
        </div>
      </div>

      {/* Start price */}
      <div className="text-center py-3 border-t border-b border-hairline">
        <div className="text-xs text-muted mb-1">Predicted at:</div>
        <div className="font-mono text-xl">{formatPrice(startPrice)}</div>
      </div>

      {/* Current price */}
      <div className="text-center">
        <div className="text-xs text-muted mb-1">Current Price (1 ∞8)</div>
        <div className="font-mono text-3xl font-semibold">
          {formatPrice(currentPrice)}
        </div>
        {/* Change indicator */}
        <div
          className={cn(
            "flex items-center justify-center gap-1 mt-1 text-xs",
            isUp ? "text-ink" : "text-muted"
          )}
        >
          {isUp ? (
            <TrendingUp className="w-3 h-3" />
          ) : (
            <TrendingDown className="w-3 h-3" />
          )}
          <span className="font-mono">
            {isUp ? "+" : ""}
            {formatPrice(priceChange)}
          </span>
        </div>
      </div>
    </div>
  );
}

