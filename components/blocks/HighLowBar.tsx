"use client";

import { formatPrice } from "@/lib/format";

interface HighLowBarProps {
  high: number;
  low: number;
  current?: number;
}

export function HighLowBar({ high, low, current }: HighLowBarProps) {
  // Calculate position of current price on the bar
  const range = high - low;
  const position = current && range > 0 ? ((current - low) / range) * 100 : 50;

  return (
    <div className="py-3">
      <div className="flex items-center justify-between mb-2">
        <div className="text-center">
          <div className="text-[10px] text-muted uppercase tracking-wider mb-0.5">
            High
          </div>
          <div className="font-mono text-sm font-medium">{formatPrice(high)}</div>
        </div>
        <div className="text-center">
          <div className="text-[10px] text-muted uppercase tracking-wider mb-0.5">
            Low
          </div>
          <div className="font-mono text-sm font-medium">{formatPrice(low)}</div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="relative h-1 bg-hairline rounded-full">
        <div
          className="absolute h-full bg-ink/30 rounded-full"
          style={{
            left: "0%",
            width: `${position}%`,
          }}
        />
        {current && (
          <div
            className="absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-ink rounded-full shadow-sm transition-all duration-300"
            style={{ left: `${position}%`, transform: "translate(-50%, -50%)" }}
          />
        )}
      </div>
    </div>
  );
}


