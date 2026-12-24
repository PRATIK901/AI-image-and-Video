import { readEnv } from "./env";
import { createHealth, startHealthServer } from "./health";
import { createLogger } from "./log";
import { flushMonitoring, reportError, startMonitoring } from "./monitoring";
import { startSyncJobs } from "./sync-jobs";
import { runWorker } from "./worker";

// Entry point of the render worker (npm start / the Docker image).

const log = createLogger();

async function main() {
  const env = readEnv();
  startMonitoring({
    dsn: env.SENTRY_DSN,
    workerId: env.WORKER_ID,
    release: env.RAILWAY_GIT_COMMIT_SHA,
  });
  const health = createHealth(env.POLL_INTERVAL_MS);
  const server = env.PORT ? startHealthServer(env.PORT, health, log) : null;
  const stopSyncJobs = env.CRON_SECRET
    ? startSyncJobs({
        appUrl: env.APP_URL,
        cronSecret: env.CRON_SECRET,
        everyMinutes: env.SYNC_JOBS_EVERY_MINUTES,
        log: log.child("job check"),
      })
    : null;
  await runWorker(env, health.beat);
  stopSyncJobs?.();
  server?.close();
  await flushMonitoring();
}

main().catch(async (error) => {
  log.error(error instanceof Error ? error.message : String(error));
  reportError(error, { stage: "start" });
  await flushMonitoring();
  process.exit(1);
});
