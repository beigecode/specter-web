"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Check, X } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { PredictionRound } from "@/lib/gameEngine";

interface ResultReceiptProps {
  isOpen: boolean;
  onClose: () => void;
  round: PredictionRound | null;
  pointsDelta: number;
}

export function ResultReceipt({
  isOpen,
  onClose,
  round,
  pointsDelta,
}: ResultReceiptProps) {
  if (!round) return null;

  const won = round.won;
  const startPrice = round.startPrice;
  const endPrice = round.endPrice || 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-ink/50 z-50"
          />

          {/* Receipt */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50"
          >
            <div className="max-w-[420px] mx-auto">
              {/* Perforated edge */}
              <div className="receipt-edge bg-paper" />

              {/* Receipt body */}
              <div className="bg-paper px-6 pb-8 pt-4 space-y-6">
                {/* Result icon */}
                <div className="flex justify-center">
                  <div
                    className={cn(
                      "w-16 h-16 rounded-full flex items-center justify-center",
                      won
                        ? "bg-ink/10 pattern-up"
                        : "bg-ink/10 pattern-down"
                    )}
                  >
                    {won ? (
                      <Check className="w-8 h-8 text-ink" strokeWidth={3} />
                    ) : (
                      <X className="w-8 h-8 text-ink" strokeWidth={3} />
                    )}
                  </div>
                </div>

                {/* Result text */}
                <div className="text-center">
                  <h2 className="font-display text-3xl font-semibold mb-1">
                    {won ? "You Hit!" : "You Missed"}
                  </h2>
                  <p className="text-muted text-sm">
                    {won ? "Nice prediction! 🎯" : "Better luck next time"}
                  </p>
                </div>

                {/* Price comparison */}
                <div className="border border-hairline rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted">Start Price</span>
                    <span className="font-mono">{formatPrice(startPrice)}</span>
                  </div>
                  <div className="flex items-center justify-center">
                    <span className="text-2xl">↓</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted">End Price</span>
                    <span className="font-mono text-lg font-semibold">
                      {formatPrice(endPrice)}
                    </span>
                  </div>
                </div>

                {/* Points delta */}
                <div className="text-center py-4 border-t border-b border-hairline border-dashed">
                  <div className="text-xs text-muted uppercase tracking-wider mb-1">
                    Points
                  </div>
                  <div
                    className={cn(
                      "font-mono text-4xl font-bold",
                      pointsDelta > 0 ? "text-ink" : "text-muted"
                    )}
                  >
                    {pointsDelta > 0 ? "+" : ""}
                    {pointsDelta}
                  </div>
                </div>

                {/* Prediction direction */}
                <div className="text-center text-xs text-muted">
                  Your Prediction:{" "}
                  <span className="font-semibold text-ink">
                    {round.direction}
                  </span>
                  {" → "}
                  {formatPrice(startPrice)} → {formatPrice(endPrice)}
                </div>

                {/* Next action */}
                <button
                  onClick={onClose}
                  className="w-full py-4 bg-ink text-paper rounded-lg font-semibold text-sm uppercase tracking-wider hover:bg-ink/90 transition-colors"
                >
                  Next Prediction
                </button>

                {/* Receipt footer */}
                <div className="text-center text-[10px] text-muted font-mono space-y-1">
                  <div>— — — — — — — — — — — —</div>
                  <div>∞8 PREDICTION GAME</div>
                  <div>Virtual Points Only • No Real Value</div>
                  <div>{new Date().toLocaleString()}</div>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

