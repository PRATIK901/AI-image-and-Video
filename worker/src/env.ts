import os from "node:os";
import { z } from "zod";

// The worker's settings, checked once at start (names and where to find them: .env.example).

const schema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET: z.string().min(1),
  APP_URL: z.url(),
  WORKER_SECRET: z.string().min(32, "WORKER_SECRET must be at least 32 characters"),
  WORKER_ID: z.string().min(1).max(80).default(`${os.hostname()}-${process.pid}`),
  POLL_INTERVAL_MS: z.coerce.number().int().min(500).max(60_000).default(5000),
  TEMP_DIR: z.string().min(1).default(os.tmpdir()),
  FFMPEG_PATH: z.string().min(1).default("ffmpeg"),
  FFPROBE_PATH: z.string().min(1).default("ffprobe"),
  // Optional: Sentry error reports (same DSN as NEXT_PUBLIC_SENTRY_DSN in the app)
  SENTRY_DSN: z.preprocess((value) => (value === "" ? undefined : value), z.url().optional()),
  // set by Railway: the deployed git commit (names the release in Sentry)
  RAILWAY_GIT_COMMIT_SHA: z.string().optional(),
});

export type WorkerEnv = z.infer<typeof schema>;

export function readEnv(source: NodeJS.ProcessEnv = process.env): WorkerEnv {
  const result = schema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `  ${issue.path.join(".")}: ${issue.message}`,
    );
    throw new Error(`Missing or wrong settings (see worker/.env.example):\n${problems.join("\n")}`);
  }
  return result.data;
}
