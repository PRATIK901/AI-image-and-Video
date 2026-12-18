import { readEnv } from "./env";
import { createLogger } from "./log";
import { runWorker } from "./worker";

// Entry point of the render worker (npm start / the Docker image).

const log = createLogger();

async function main() {
  const env = readEnv();
  await runWorker(env);
}

main().catch((error) => {
  log.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
