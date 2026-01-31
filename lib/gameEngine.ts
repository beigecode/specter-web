import { getItem, setItem, getTodayKey } from "./storage";

export type Direction = "UP" | "DOWN";

export interface PredictionRound {
  roundId: string;
  startTs: number;
  endTs: number;
  startPrice: number;
  direction: Direction;
  settled: boolean;
  endPrice?: number;
  won?: boolean;
}

export interface GameStats {
  points: number;
  wins: number;
  losses: number;
  todayCorrects: number;
  todayKey: string;
  history: PredictionRound[];
}

const ROUND_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const POINTS_WIN = 100;
const POINTS_LOSE = -50;

const DEFAULT_STATS: GameStats = {
  points: 1000, // Start with some points
  wins: 0,
  losses: 0,
  todayCorrects: 0,
  todayKey: getTodayKey(),
  history: [],
};

/**
 * Get current game stats, resetting daily counters if needed
 */
export function getStats(): GameStats {
  const stats = getItem<GameStats>("game_stats", DEFAULT_STATS);

  // Reset daily counters if it's a new day
  const today = getTodayKey();
  if (stats.todayKey !== today) {
    stats.todayCorrects = 0;
    stats.todayKey = today;
    setItem("game_stats", stats);
  }

  return stats;
}

/**
 * Get the current active round (if any)
 */
export function getActiveRound(): PredictionRound | null {
  return getItem<PredictionRound | null>("active_round", null);
}

/**
 * Check if there's an active unsettled round
 */
export function hasActiveRound(): boolean {
  const round = getActiveRound();
  return round !== null && !round.settled;
}

/**
 * Start a new prediction round
 */
export function startRound(
  direction: Direction,
  startPrice: number
): PredictionRound {
  const now = Date.now();
  const round: PredictionRound = {
    roundId: `r_${now}`,
    startTs: now,
    endTs: now + ROUND_DURATION_MS,
    startPrice,
    direction,
    settled: false,
  };

  setItem("active_round", round);
  return round;
}

/**
 * Settle the current round
 */
export function settleRound(endPrice: number): {
  round: PredictionRound;
  pointsDelta: number;
} {
  const round = getActiveRound();
  if (!round || round.settled) {
    throw new Error("No active round to settle");
  }

  // Determine if prediction was correct
  const priceWentUp = endPrice > round.startPrice;
  const won =
    (round.direction === "UP" && priceWentUp) ||
    (round.direction === "DOWN" && !priceWentUp);

  const pointsDelta = won ? POINTS_WIN : POINTS_LOSE;

  // Update round
  const settledRound: PredictionRound = {
    ...round,
    settled: true,
    endPrice,
    won,
  };

  // Update stats
  const stats = getStats();
  stats.points = Math.max(0, stats.points + pointsDelta);
  if (won) {
    stats.wins += 1;
    stats.todayCorrects += 1;
  } else {
    stats.losses += 1;
  }

  // Add to history (keep last 50)
  stats.history = [settledRound, ...stats.history].slice(0, 50);

  // Save
  setItem("active_round", settledRound);
  setItem("game_stats", stats);

  return { round: settledRound, pointsDelta };
}

/**
 * Clear the active round (to start a new one)
 */
export function clearActiveRound(): void {
  setItem("active_round", null);
}

/**
 * Calculate win rate percentage
 */
export function calculateWinRate(stats: GameStats): number {
  const total = stats.wins + stats.losses;
  if (total === 0) return 0;
  return (stats.wins / total) * 100;
}

/**
 * Get time remaining in the current round (in seconds)
 */
export function getTimeRemaining(): number {
  const round = getActiveRound();
  if (!round || round.settled) return 0;

  const remaining = Math.max(0, round.endTs - Date.now());
  return Math.ceil(remaining / 1000);
}

/**
 * Check if current round should be settled
 */
export function shouldSettle(): boolean {
  const round = getActiveRound();
  if (!round || round.settled) return false;
  return Date.now() >= round.endTs;
}


