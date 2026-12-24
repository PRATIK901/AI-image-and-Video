import { createServer, type Server } from "node:http";
import type { Logger } from "./log";

// Health check for Railway: GET /health answers 200 while the work loop is alive and 503 when
// it has been silent too long (stuck). Railway checks it when a deploy starts and while it runs.
// The loop calls beat() every round and every 20 s while it renders.

export type Health = { beat: () => void; status: (now?: number) => HealthStatus };
export type HealthStatus = { ok: boolean; silentSeconds: number };

/** Silent longer than this = stuck. Waits after errors are 3 × the poll interval, so allow more. */
export const maxSilenceMs = (pollIntervalMs: number) => Math.max(120_000, pollIntervalMs * 6);

export function createHealth(pollIntervalMs: number, now = Date.now()): Health {
  let lastBeat = now;
  const limit = maxSilenceMs(pollIntervalMs);
  return {
    beat: () => {
      lastBeat = Date.now();
    },
    status: (at = Date.now()) => {
      const silent = Math.max(0, at - lastBeat);
      return { ok: silent <= limit, silentSeconds: Math.round(silent / 1000) };
    },
  };
}

/** Listens on `port` (Railway's PORT). Only /health exists; everything else is 404. */
export function startHealthServer(port: number, health: Health, log: Logger): Server {
  const server = createServer((request, response) => {
    if (request.method !== "GET" || request.url?.split("?")[0] !== "/health") {
      response.writeHead(404).end();
      return;
    }
    const status = health.status();
    response
      .writeHead(status.ok ? 200 : 503, {
        "content-type": "application/json",
        "cache-control": "no-store",
      })
      .end(JSON.stringify(status));
  });
  server.listen(port, () => log.info("Health check ready", { port, path: "/health" }));
  return server;
}
