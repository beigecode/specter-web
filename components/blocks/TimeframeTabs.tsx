"use client";

import { cn } from "@/lib/utils";
import type { Timeframe } from "@/lib/providers/types";

interface TimeframeTabsProps {
  value: Timeframe;
  onChange: (value: Timeframe) => void;
}

const timeframes: { value: Timeframe; label: string }[] = [
  { value: "24h", label: "24h" },
  { value: "7d", label: "7d" },
  { value: "30d", label: "30d" },
  { value: "all", label: "All" },
];

export function TimeframeTabs({ value, onChange }: TimeframeTabsProps) {
  return (
    <div className="flex items-center gap-1 p-1 bg-hairline/50 rounded-lg">
      {timeframes.map((tf) => (
        <button
          key={tf.value}
          onClick={() => onChange(tf.value)}
          className={cn(
            "flex-1 px-4 py-1.5 text-xs font-medium rounded-md transition-all",
            value === tf.value
              ? "bg-ink text-paper shadow-sm"
              : "text-muted hover:text-ink"
          )}
        >
          {tf.label}
        </button>
      ))}
    </div>
  );
}


