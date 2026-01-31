"use client";

import { useState, useEffect } from "react";
import { Trophy, Target, Percent, TrendingUp, TrendingDown } from "lucide-react";
import { getStats, calculateWinRate, type GameStats, type PredictionRound } from "@/lib/gameEngine";
import { formatPrice, formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: React.ElementType;
}) {
  return (
    <div className="border border-hairline rounded-lg p-4 text-center">
      <div className="w-10 h-10 mx-auto mb-3 rounded-full bg-ink/5 flex items-center justify-center">
        <Icon className="w-5 h-5" />
      </div>
      <div className="font-mono text-3xl font-semibold mb-1">{value}</div>
      <div className="text-xs text-muted uppercase tracking-wider">{label}</div>
    </div>
  );
}

function HistoryItem({ round }: { round: PredictionRound }) {
  const won = round.won;
  const date = new Date(round.startTs);

  return (
    <div className="flex items-center gap-3 py-3 border-b border-hairline last:border-0">
      {/* Result indicator */}
      <div
        className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center",
          won ? "bg-ink/10 pattern-up" : "bg-ink/10 pattern-down"
        )}
      >
        {round.direction === "UP" ? (
          <TrendingUp className="w-4 h-4" />
        ) : (
          <TrendingDown className="w-4 h-4" />
        )}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">
            {won ? "Won" : "Lost"}
          </span>
          <span className="text-xs text-muted">
            ({round.direction})
          </span>
        </div>
        <div className="text-xs text-muted font-mono">
          {formatPrice(round.startPrice)} → {formatPrice(round.endPrice || 0)}
        </div>
      </div>

      {/* Time */}
      <div className="text-xs text-muted">
        {formatRelativeTime(date)}
      </div>
    </div>
  );
}

export default function StatsPage() {
  const [stats, setStats] = useState<GameStats | null>(null);

  useEffect(() => {
    setStats(getStats());
  }, []);

  if (!stats) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-8 w-32 rounded" />
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton h-32 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  const winRate = calculateWinRate(stats);
  const totalGames = stats.wins + stats.losses;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center py-4">
        <div className="font-display text-4xl font-semibold mb-2">
          {stats.points.toLocaleString()}
          <span className="text-xl text-muted ml-2">∞8</span>
        </div>
        <div className="text-sm text-muted">Total Points</div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="Today's Corrects"
          value={stats.todayCorrects}
          icon={Target}
        />
        <StatCard
          label="Win Rate"
          value={`${winRate.toFixed(1)}%`}
          icon={Percent}
        />
        <StatCard
          label="Total Wins"
          value={stats.wins}
          icon={Trophy}
        />
        <StatCard
          label="Total Games"
          value={totalGames}
          icon={TrendingUp}
        />
      </div>

      {/* Win/Loss bar */}
      {totalGames > 0 && (
        <div className="border border-hairline rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-muted mb-2">
            <span>Wins: {stats.wins}</span>
            <span>Losses: {stats.losses}</span>
          </div>
          <div className="h-2 bg-hairline rounded-full overflow-hidden flex">
            <div
              className="h-full bg-ink transition-all duration-500 pattern-up"
              style={{ width: `${winRate}%` }}
            />
          </div>
        </div>
      )}

      {/* History */}
      <div className="border border-hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-hairline">
          <h3 className="font-medium">Recent History</h3>
        </div>
        <div className="px-4 max-h-80 overflow-y-auto no-scrollbar">
          {stats.history.length === 0 ? (
            <div className="py-8 text-center text-muted text-sm">
              No predictions yet. Start playing to see your history!
            </div>
          ) : (
            stats.history.slice(0, 20).map((round) => (
              <HistoryItem key={round.roundId} round={round} />
            ))
          )}
        </div>
      </div>

      {/* Leaderboard teaser */}
      <div className="border border-hairline rounded-lg p-4 text-center">
        <Trophy className="w-8 h-8 mx-auto mb-2 text-muted" />
        <h3 className="font-medium mb-1">Global Leaderboard</h3>
        <p className="text-sm text-muted">Coming soon...</p>
      </div>
    </div>
  );
}

