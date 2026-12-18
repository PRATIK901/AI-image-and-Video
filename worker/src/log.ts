// Plain, readable log lines (Railway shows them as they come):
//   2026-12-18T10:00:00.000Z INFO  [task 1a2b3c4d] Rendered 9:16 in 41.2s  size=12.4MB

type Level = "INFO" | "WARN" | "ERROR";
type Fields = Record<string, string | number | boolean | null | undefined>;

function write(level: Level, scope: string | null, message: string, fields?: Fields) {
  const extra = fields
    ? Object.entries(fields)
        .filter(([, value]) => value !== undefined)
        .map(([key, value]) => ` ${key}=${value}`)
        .join("")
    : "";
  const line = `${new Date().toISOString()} ${level.padEnd(5)} ${scope ? `[${scope}] ` : ""}${message}${extra}`;
  (level === "ERROR" ? console.error : console.log)(line);
}

export type Logger = {
  info: (message: string, fields?: Fields) => void;
  warn: (message: string, fields?: Fields) => void;
  error: (message: string, fields?: Fields) => void;
  child: (scope: string) => Logger;
};

export function createLogger(scope: string | null = null): Logger {
  return {
    info: (message, fields) => write("INFO", scope, message, fields),
    warn: (message, fields) => write("WARN", scope, message, fields),
    error: (message, fields) => write("ERROR", scope, message, fields),
    child: (child) => createLogger(scope ? `${scope} ${child}` : child),
  };
}

export const seconds = (since: number) => `${((Date.now() - since) / 1000).toFixed(1)}s`;
export const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)}MB`;
