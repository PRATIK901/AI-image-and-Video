// Settings of the end-to-end tests. The full flow runs only against a LOCAL Supabase and the
// fake services (GitHub Actions sets these, see .github/workflows/ci.yml): never against the
// real project or the real providers.

export const e2e = {
  appUrl: process.env.E2E_APP_URL ?? "http://localhost:3000",
  fakeServices: process.env.E2E_FAKE_SERVICES_URL ?? "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  workerSecret: process.env.WORKER_SECRET ?? "",
  bucket: process.env.R2_BUCKET ?? "e2e-media",
  /** Where the local Supabase keeps its emails (Mailpit, supabase/config.toml [local_smtp]). */
  mailUrl: process.env.E2E_MAIL_URL ?? "http://127.0.0.1:54324",
};

const isLocal = (url: string) => /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url);

/** Why the full flow can't run here (null = it can). */
export function flowBlocker(): string | null {
  if (!isLocal(e2e.fakeServices)) return "E2E_FAKE_SERVICES_URL isn't a local fake server";
  if (!isLocal(e2e.supabaseUrl)) return "NEXT_PUBLIC_SUPABASE_URL isn't a local Supabase";
  if (!e2e.serviceRoleKey || !e2e.workerSecret) {
    return "SUPABASE_SERVICE_ROLE_KEY or WORKER_SECRET is missing";
  }
  return null;
}
