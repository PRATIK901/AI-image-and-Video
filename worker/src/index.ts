import { readEnv } from "./env";
import { createLogger } from "./log";
import { flushMonitoring, reportError, startMonitoring } from "./monitoring";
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
  await runWorker(env);
  await flushMonitoring();
}

main().catch(async (error) => {
  log.error(error instanceof Error ? error.message : String(error));
  reportError(error, { stage: "start" });
  await flushMonitoring();
  process.exit(1);
});
