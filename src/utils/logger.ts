/* eslint-disable no-console */

type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const LEVEL_STYLES: Record<LogLevel, string> = {
  debug: "color: #9aa0a6",
  info: "color: #4e9af1",
  warn: "color: #f5c542",
  error: "color: #e74c5e; font-weight: bold",
};

let minLevel: LogLevel = "debug";

export function setLogLevel(level: LogLevel): void {
  minLevel = level;
}

function shouldLog(level: LogLevel): boolean {
  return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[minLevel];
}

function formatTag(tag: string): string {
  return `[TabMgr:${tag}]`;
}

export function createLogger(tag: string): {
  debug: (...args: unknown[]) => void;
  info: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
} {
  const prefix = formatTag(tag);

  return {
    debug(...args: unknown[]): void {
      if (shouldLog("debug")) {
        console.debug(`%c${prefix}`, LEVEL_STYLES.debug, ...args);
      }
    },
    info(...args: unknown[]): void {
      if (shouldLog("info")) {
        console.info(`%c${prefix}`, LEVEL_STYLES.info, ...args);
      }
    },
    warn(...args: unknown[]): void {
      if (shouldLog("warn")) {
        console.warn(`%c${prefix}`, LEVEL_STYLES.warn, ...args);
      }
    },
    error(...args: unknown[]): void {
      if (shouldLog("error")) {
        console.error(`%c${prefix}`, LEVEL_STYLES.error, ...args);
      }
    },
  };
}
