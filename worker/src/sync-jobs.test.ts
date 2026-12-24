import { describe, expect, it, vi } from "vitest";
import { createLogger } from "./log";
import { callSyncJobs, startSyncJobs, syncJobsUrl } from "./sync-jobs";

const log = createLogger();
const secret = "s".repeat(32);

describe("callSyncJobs", () => {
  it("calls the app's job check with the cron secret", async () => {
    const fetcher = vi.fn(async () => new Response("{}", { status: 200 }));
    expect(
      await callSyncJobs({ appUrl: "https://app.test", cronSecret: secret, log, fetcher }),
    ).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe("https://app.test/api/cron/sync-jobs");
    expect(init.headers).toEqual({ authorization: `Bearer ${secret}` });
  });

  it("never throws: a refusal or a network error is only logged", async () => {
    const warn = vi.spyOn(log, "warn").mockImplementation(() => {});
    const refused = vi.fn(async () => new Response("", { status: 401 }));
    expect(
      await callSyncJobs({ appUrl: "https://app.test", cronSecret: secret, log, fetcher: refused }),
    ).toBe(false);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("CRON_SECRET"));
    const down = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    });
    expect(
      await callSyncJobs({ appUrl: "https://app.test", cronSecret: secret, log, fetcher: down }),
    ).toBe(false);
    warn.mockRestore();
  });
});

describe("startSyncJobs", () => {
  it("calls every N minutes until stopped", async () => {
    vi.useFakeTimers();
    const info = vi.spyOn(log, "info").mockImplementation(() => {});
    const fetcher = vi.fn(async () => new Response("{}", { status: 200 }));
    const stop = startSyncJobs({
      appUrl: "https://app.test",
      cronSecret: secret,
      everyMinutes: 5,
      log,
      fetcher,
    });
    expect(fetcher).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
    stop();
    await vi.advanceTimersByTimeAsync(10 * 60_000);
    expect(fetcher).toHaveBeenCalledTimes(2);
    info.mockRestore();
    vi.useRealTimers();
  });

  it("builds the address from APP_URL (a path in it is ignored)", () => {
    expect(String(syncJobsUrl("https://app.test/"))).toBe("https://app.test/api/cron/sync-jobs");
  });
});
