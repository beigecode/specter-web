/**
 * Specter Debug Logger
 * 
 * Provides detailed console logging for debugging the wizard flow.
 * Enable by setting NEXT_PUBLIC_DEBUG=true in .env or localStorage.
 */

'use client';

// Check if debug mode is enabled
function isDebugEnabled(): boolean {
  if (typeof window !== 'undefined') {
    // Check localStorage first (can be toggled at runtime)
    if (localStorage.getItem('specter_debug') === 'true') return true;
  }
  // Check env variable
  if (process.env.NEXT_PUBLIC_DEBUG === 'true') return true;
  // Default to true for development
  if (process.env.NODE_ENV === 'development') return true;
  return false;
}

// Color codes for different log types
const COLORS = {
  info: '#3b82f6',      // blue
  success: '#22c55e',   // green
  warn: '#f59e0b',      // amber
  error: '#ef4444',     // red
  debug: '#8b5cf6',     // purple
  step: '#f97316',      // orange
  tx: '#06b6d4',        // cyan
  wallet: '#ec4899',    // pink
  api: '#14b8a6',       // teal
};

type LogLevel = keyof typeof COLORS;

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  data?: unknown;
}

// Store logs in memory for export
const logHistory: LogEntry[] = [];
const MAX_LOG_HISTORY = 500;

function getTimestamp(): string {
  const now = new Date();
  return now.toISOString().split('T')[1].replace('Z', '');
}

function formatModule(module: string): string {
  return module.padEnd(20);
}

function log(level: LogLevel, module: string, message: string, data?: unknown): void {
  const timestamp = getTimestamp();
  const entry: LogEntry = { timestamp, level, module, message, data };
  
  // Always store in history
  logHistory.push(entry);
  if (logHistory.length > MAX_LOG_HISTORY) {
    logHistory.shift();
  }
  
  // Only print if debug enabled
  if (!isDebugEnabled()) return;
  
  const color = COLORS[level];
  const prefix = `%c[${timestamp}] [${formatModule(module)}]`;
  const style = `color: ${color}; font-weight: bold;`;
  
  if (data !== undefined) {
    console.groupCollapsed(`${prefix} ${message}`, style);
    console.log(data);
    console.groupEnd();
  } else {
    console.log(`${prefix} ${message}`, style);
  }
}

// Export logger functions
export const logger = {
  // General logging
  info: (module: string, message: string, data?: unknown) => log('info', module, message, data),
  success: (module: string, message: string, data?: unknown) => log('success', module, message, data),
  warn: (module: string, message: string, data?: unknown) => log('warn', module, message, data),
  error: (module: string, message: string, data?: unknown) => log('error', module, message, data),
  debug: (module: string, message: string, data?: unknown) => log('debug', module, message, data),
  
  // Specialized logging
  step: (step: string, status: string, data?: unknown) => log('step', 'WizardStep', `${step}: ${status}`, data),
  tx: (action: string, signature?: string, data?: unknown) => {
    const msg = signature ? `${action} - sig: ${signature.slice(0, 16)}...` : action;
    log('tx', 'Transaction', msg, data);
  },
  wallet: (action: string, address?: string, data?: unknown) => {
    const msg = address ? `${action} - ${address.slice(0, 8)}...${address.slice(-4)}` : action;
    log('wallet', 'Wallet', msg, data);
  },
  api: (endpoint: string, status: 'request' | 'response' | 'error', data?: unknown) => {
    log('api', 'API', `${endpoint} [${status}]`, data);
  },
  
  // Utility functions
  group: (label: string) => {
    if (isDebugEnabled()) console.group(`%c[Specter] ${label}`, 'color: #f97316; font-weight: bold;');
  },
  groupEnd: () => {
    if (isDebugEnabled()) console.groupEnd();
  },
  table: (data: unknown) => {
    if (isDebugEnabled()) console.table(data);
  },
  
  // Get all logs for export/debugging
  getHistory: () => [...logHistory],
  
  // Export logs as JSON for debugging
  exportLogs: () => {
    const json = JSON.stringify(logHistory, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `specter-debug-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },
  
  // Enable/disable debug mode at runtime
  enable: () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('specter_debug', 'true');
      console.log('%c[Specter] Debug mode ENABLED', 'color: #22c55e; font-weight: bold;');
    }
  },
  disable: () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem('specter_debug');
      console.log('%c[Specter] Debug mode DISABLED', 'color: #ef4444; font-weight: bold;');
    }
  },
  
  // Print a banner with current state
  banner: (title: string, details: Record<string, unknown>) => {
    if (!isDebugEnabled()) return;
    console.log('%c╔══════════════════════════════════════════════════════════╗', 'color: #f97316;');
    console.log(`%c║ ${title.padEnd(58)} ║`, 'color: #f97316; font-weight: bold;');
    console.log('%c╠══════════════════════════════════════════════════════════╣', 'color: #f97316;');
    Object.entries(details).forEach(([key, value]) => {
      const line = `${key}: ${String(value)}`.slice(0, 56);
      console.log(`%c║ ${line.padEnd(58)} ║`, 'color: #f97316;');
    });
    console.log('%c╚══════════════════════════════════════════════════════════╝', 'color: #f97316;');
  },
};

// Make logger available globally for debugging in console
if (typeof window !== 'undefined') {
  (window as unknown as { specterLogger: typeof logger }).specterLogger = logger;
}

export default logger;
