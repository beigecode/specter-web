"use client";

import { ThumbsUp, ThumbsDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Direction } from "@/lib/gameEngine";

interface UpDownButtonsProps {
  onSelect: (direction: Direction) => void;
  disabled?: boolean;
  selected?: Direction | null;
}

export function UpDownButtons({
  onSelect,
  disabled,
  selected,
}: UpDownButtonsProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {/* UP Button - diagonal hatch pattern */}
      <button
        onClick={() => onSelect("UP")}
        disabled={disabled}
        className={cn(
          "relative flex flex-col items-center justify-center gap-2 py-6 rounded-lg border-2 transition-all",
          "hover:scale-[1.02] active:scale-[0.98]",
          selected === "UP"
            ? "border-ink bg-ink text-paper"
            : "border-hairline hover:border-ink/50",
          disabled && "opacity-50 cursor-not-allowed hover:scale-100"
        )}
      >
        {/* Pattern overlay for UP */}
        <div
          className={cn(
            "absolute inset-0 rounded-lg opacity-20 pointer-events-none",
            selected !== "UP" && "pattern-up"
          )}
        />
        <ThumbsUp
          className="w-8 h-8 relative z-10"
          strokeWidth={selected === "UP" ? 2.5 : 2}
        />
        <span className="text-sm font-semibold uppercase tracking-wider relative z-10">
          UP
        </span>
      </button>

      {/* DOWN Button - stipple pattern */}
      <button
        onClick={() => onSelect("DOWN")}
        disabled={disabled}
        className={cn(
          "relative flex flex-col items-center justify-center gap-2 py-6 rounded-lg border-2 transition-all",
          "hover:scale-[1.02] active:scale-[0.98]",
          selected === "DOWN"
            ? "border-ink bg-ink text-paper"
            : "border-hairline hover:border-ink/50",
          disabled && "opacity-50 cursor-not-allowed hover:scale-100"
        )}
      >
        {/* Pattern overlay for DOWN */}
        <div
          className={cn(
            "absolute inset-0 rounded-lg opacity-20 pointer-events-none",
            selected !== "DOWN" && "pattern-down"
          )}
        />
        <ThumbsDown
          className="w-8 h-8 relative z-10"
          strokeWidth={selected === "DOWN" ? 2.5 : 2}
        />
        <span className="text-sm font-semibold uppercase tracking-wider relative z-10">
          DOWN
        </span>
      </button>
    </div>
  );
}


