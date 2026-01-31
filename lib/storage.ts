/**
 * Typed localStorage wrapper with JSON serialization
 */

const PREFIX = "inf8_";

export function getItem<T>(key: string, defaultValue: T): T {
  if (typeof window === "undefined") return defaultValue;

  try {
    const item = localStorage.getItem(PREFIX + key);
    if (item === null) return defaultValue;
    return JSON.parse(item) as T;
  } catch {
    return defaultValue;
  }
}

export function setItem<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;

  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or other error
    console.warn("Failed to save to localStorage:", key);
  }
}

export function removeItem(key: string): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(PREFIX + key);
}

/**
 * Get today's date key for daily resets
 */
export function getTodayKey(): string {
  return new Date().toISOString().split("T")[0];
}

