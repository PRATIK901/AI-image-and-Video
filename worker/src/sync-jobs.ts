import type { Logger } from "./log";

// Calls the app's job check (GET /api/cron/sync-jobs) every few minutes. Needed while the site
// is on Vercel's free plan, which runs crons only once a day: this check finishes Prodia jobs,
// rescues jobs whose webhook was lost, moves ads forward and sends waiting emails. It is safe to
// run often or twice at once (the app's code is idempotent). Off when CRON_SECRET is empty.

export type SyncJobsOptions = {
  appUrl: string;
  cronSecret: string;
  everyMinutes: number;
  log: Logger;
  fetcher?: typeof fetch;
};

export const syncJobsUrl = (appUrl: string) => new URL("/api/cron/sync-jobs", appUrl);

/** One call. Never throws: a failure is logged and the next round tries again. */
export async function callSyncJobs({
  appUrl,
  cronSecret,
  log,
  fetcher = fetch,
}: Omit<SyncJobsOptions, "everyMinutes">) {
  try {
    const response = await fetcher(syncJobsUrl(appUrl), {
      headers: { authorization: `Bearer ${cronSecret}` },
      signal: AbortSignal.timeout(120_000),
    });
    if (response.ok) return true;
    log.warn(
      response.status === 401
        ? "Job check refused (401): CRON_SECRET differs from the app's"
        : `Job check failed (HTTP ${response.status})`,
    );
  } catch (error) {
    log.warn(`Job check failed: ${error instanceof Error ? error.message : String(error)}`);
  }
  return false;
}

/** Starts the timer (first call after one interval). Returns a function that stops it. */
export function startSyncJobs(options: SyncJobsOptions) {
  const timer = setInterval(() => void callSyncJobs(options), options.everyMinutes * 60_000);
  timer.unref(); // never keeps the process alive on shutdown
  options.log.info("Job check timer started", { every: `${options.everyMinutes}min` });
  return () => clearInterval(timer);
}
