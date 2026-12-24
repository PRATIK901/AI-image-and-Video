import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { createHealth, maxSilenceMs, startHealthServer } from "./health";
import { createLogger } from "./log";

describe("createHealth", () => {
  it("is healthy right after a beat and unhealthy once the loop is silent too long", () => {
    const start = Date.now();
    const health = createHealth(5000, start);
    expect(health.status(start + 60_000)).toEqual({ ok: true, silentSeconds: 60 });
    expect(health.status(start + 121_000).ok).toBe(false);
    health.beat();
    expect(health.status().ok).toBe(true);
  });

  it("allows longer silences for slow polling (waits after errors are 3 × the interval)", () => {
    expect(maxSilenceMs(5000)).toBe(120_000);
    expect(maxSilenceMs(60_000)).toBe(360_000);
  });
});

describe("startHealthServer", () => {
  let close: (() => void) | null = null;
  afterEach(() => close?.());

  it("answers GET /health with 200 or 503, and 404 for anything else", async () => {
    let ok = true;
    const health = { beat: () => {}, status: () => ({ ok, silentSeconds: ok ? 1 : 500 }) };
    const server = startHealthServer(0, health, createLogger());
    close = () => server.close();
    await new Promise((resolve) => server.once("listening", resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

    const good = await fetch(`${base}/health`);
    expect(good.status).toBe(200);
    expect(await good.json()).toEqual({ ok: true, silentSeconds: 1 });
    ok = false;
    expect((await fetch(`${base}/health`)).status).toBe(503);
    expect((await fetch(`${base}/`)).status).toBe(404);
    expect((await fetch(`${base}/health`, { method: "POST" })).status).toBe(404);
  });
});
