// Extra checks for the LIVE site's settings (npm run prod:env-check, which reads
// .env.production.local): values that are valid on your computer but wrong in production.
// `dev` = the values in .env.local, to spot production settings copied from development.
// Plain code (no Next.js, no zod): the script runs it with Node directly.

export type Values = Record<string, string | undefined>;
export type ProductionProblem = { key: string; level: "error" | "warning"; message: string };

const isLocal = (value: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:|\/|$)/.test(value);

/** Must be different from development: reusing them would link the two sites. */
const OWN_SECRETS = ["WEBHOOK_SECRET", "CRON_SECRET", "WORKER_SECRET"] as const;

export function productionProblems(values: Values, dev: Values = {}): ProductionProblem[] {
  const problems: ProductionProblem[] = [];
  const get = (key: string) => values[key]?.trim() ?? "";
  const error = (key: string, message: string) => problems.push({ key, level: "error", message });
  const warn = (key: string, message: string) => problems.push({ key, level: "warning", message });

  for (const key of ["NEXT_PUBLIC_APP_URL", "NEXT_PUBLIC_SUPABASE_URL", "R2_PUBLIC_URL"]) {
    const value = get(key);
    if (!value) error(key, "is empty");
    else if (!value.startsWith("https://") || isLocal(value)) {
      error(key, "must be a public https:// address (not localhost)");
    }
  }
  if (get("NEXT_PUBLIC_APP_URL").endsWith("/")) {
    error("NEXT_PUBLIC_APP_URL", "must not end with /");
  }
  if (get("R2_PUBLIC_URL").includes(".r2.dev")) {
    warn(
      "R2_PUBLIC_URL",
      "is the r2.dev test address (slow, rate-limited): use your own file domain once you have a domain",
    );
  }

  if (get("WEBHOOK_BASE_URL")) {
    error(
      "WEBHOOK_BASE_URL",
      "must be empty in production (webhooks then go to NEXT_PUBLIC_APP_URL)",
    );
  }
  if (get("E2E_FAKE_SERVICES_URL")) {
    error("E2E_FAKE_SERVICES_URL", "must be empty: it is only for the automated tests");
  }
  if (!get("ADMIN_EMAILS") && !get("ADMIN_EMAIL")) {
    error("ADMIN_EMAILS", "is empty (and so is ADMIN_EMAIL): nobody could open /admin");
  } else if (!get("ADMIN_EMAIL")) {
    warn(
      "ADMIN_EMAIL",
      "is empty: contact-form and feedback emails go nowhere (still saved in /admin)",
    );
  }

  if (!get("RESEND_API_KEY")) warn("RESEND_API_KEY", "is empty: no emails are sent");
  else if (!get("EMAIL_FROM")) {
    warn(
      "EMAIL_FROM",
      "is empty: emails reach only your own Resend account until you verify a domain",
    );
  }
  if (!get("NEXT_PUBLIC_TURNSTILE_SITE_KEY")) {
    warn("NEXT_PUBLIC_TURNSTILE_SITE_KEY", "is empty: no bot check on the email sign-in form");
  }
  if (!get("NEXT_PUBLIC_SENTRY_DSN"))
    warn("NEXT_PUBLIC_SENTRY_DSN", "is empty: errors aren't reported");
  if (!get("NEXT_PUBLIC_POSTHOG_KEY")) warn("NEXT_PUBLIC_POSTHOG_KEY", "is empty: no analytics");

  // copied from development by mistake?
  const same = (key: string) => Boolean(get(key)) && get(key) === (dev[key]?.trim() ?? "");
  if (same("NEXT_PUBLIC_SUPABASE_URL")) {
    warn("NEXT_PUBLIC_SUPABASE_URL", "is the same project as in .env.local (development)");
  }
  if (same("R2_BUCKET")) warn("R2_BUCKET", "is the same bucket as in .env.local (development)");
  for (const key of OWN_SECRETS) {
    if (same(key)) error(key, "is the same as in .env.local: make a new one for production");
  }
  return problems;
}
