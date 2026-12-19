import { z } from "zod";

// ---------------------------------------------------------------------------
// Environment variables, checked with zod.
//
//   import { publicEnv, serverEnv } from "@/lib/env";
//   publicEnv.NEXT_PUBLIC_SUPABASE_URL   // safe anywhere (browser + server)
//   serverEnv.FAL_KEY                     // server only: throws in the browser
//
// Each variable is checked the first time it is used. So the site still runs while
// some keys are not filled in yet, and you get a clear message naming the exact
// variable as soon as a feature needs it. Run "npm run env:check" to check them all.
// Where to find each value: see .env.example.
// ---------------------------------------------------------------------------

type Schema = Record<string, z.ZodType>;

const secret = z.string().min(32, "must be at least 32 random characters");

/** Public: sent to the browser. Never put secrets here. */
const publicSchema = {
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  // Optional: leave empty to switch the service off.
  NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),
  NEXT_PUBLIC_POSTHOG_KEY: z.string().startsWith("phc_", "should start with phc_").optional(),
  NEXT_PUBLIC_POSTHOG_HOST: z.url().default("https://us.i.posthog.com"),
  // Cloudflare Turnstile ("are you human" check) on the email sign-in form. Empty = no check.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1).optional(),
} satisfies Schema;

/** Server-only secrets. */
const serverSchema = {
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  FAL_KEY: z.string().min(1),
  PRODIA_API_KEY: z.string().min(1),
  OPENROUTER_API_KEY: z.string().startsWith("sk-or-", "should start with sk-or-"),
  // Optional: OpenRouter model id for src/server/llm.ts (prompt help, text moderation).
  OPENROUTER_MODEL: z.string().min(1).default("google/gemini-2.5-flash-lite"),
  R2_ACCOUNT_ID: z.string().min(1),
  R2_ACCESS_KEY_ID: z.string().min(1),
  R2_SECRET_ACCESS_KEY: z.string().min(1),
  R2_BUCKET: z.string().min(1),
  R2_PUBLIC_URL: z.url(),
  UPSTASH_REDIS_REST_URL: z.url(),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
  RESEND_API_KEY: z.string().startsWith("re_", "should start with re_"),
  // Optional: sender of our emails, e.g. "YourBrand <hello@yourbrand.com>" (a domain verified in
  // Resend). Empty = Resend's test sender (only delivers to your own Resend account).
  EMAIL_FROM: z.string().min(3).optional(),
  // Where abuse reports ("Report this ad" on share pages) are emailed.
  ADMIN_EMAIL: z.email(),
  // Who may open the admin panel (/admin): sign-in emails, separated by commas.
  // Empty = only ADMIN_EMAIL.
  ADMIN_EMAILS: z
    .string()
    .transform((value) =>
      value
        .split(",")
        .map((email) => email.trim().toLowerCase())
        .filter(Boolean),
    )
    .pipe(z.array(z.email("every ADMIN_EMAILS entry must be an email address")))
    .optional(),
  WEBHOOK_SECRET: secret,
  // Optional: public address providers send webhooks to (a tunnel while testing locally).
  // Empty = NEXT_PUBLIC_APP_URL.
  WEBHOOK_BASE_URL: z.url().startsWith("https://", "must start with https://").optional(),
  CRON_SECRET: secret,
  WORKER_SECRET: secret,
} satisfies Schema;

// Next.js only copies NEXT_PUBLIC_ values into browser code when each one is
// written out in full like this (process.env[name] would NOT work in the browser).
const publicValues: Record<keyof typeof publicSchema, string | undefined> = {
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
};

type Env<S extends Schema> = { readonly [K in keyof S]: z.output<S[K]> };

/** Checks one variable. Returns its value, or an error message for humans. */
function parseVariable(schema: z.ZodType, raw: string | undefined) {
  // An empty line like "FAL_KEY=" in .env.local counts as missing.
  const value = raw === "" ? undefined : raw;
  const result = schema.safeParse(value);
  if (result.success) return { ok: true as const, value: result.data };
  const problem = value === undefined ? "it is missing" : result.error.issues[0]?.message;
  return { ok: false as const, problem: problem ?? "it is not valid" };
}

/** Builds an object whose properties are checked when they are read. */
function lazyEnv<S extends Schema>(
  schema: S,
  read: (key: keyof S & string) => string | undefined,
  serverOnly: boolean,
): Env<S> {
  return new Proxy({} as Env<S>, {
    get(_target, key) {
      if (typeof key !== "string" || !(key in schema)) return undefined;
      if (serverOnly && typeof window !== "undefined") {
        throw new Error(`${key} is a server-only secret and cannot be used in the browser.`);
      }
      const result = parseVariable(schema[key], read(key));
      if (!result.ok) {
        throw new Error(
          `Environment variable ${key} is not set up correctly: ${result.problem}.\n` +
            `Fix: add ${key}=... to .env.local (see .env.example for where to find it), ` +
            `then restart "npm run dev".`,
        );
      }
      return result.value;
    },
  });
}

export const publicEnv = lazyEnv(publicSchema, (key) => publicValues[key], false);
export const serverEnv = lazyEnv(serverSchema, (key) => process.env[key], true);

/** Checks every variable at once. Used by "npm run env:check". */
export function checkEnv() {
  const entries = [
    ...Object.entries(publicSchema).map(([key, schema]) => ({
      key,
      schema,
      raw: publicValues[key as keyof typeof publicSchema],
    })),
    ...Object.entries(serverSchema).map(([key, schema]) => ({
      key,
      schema,
      raw: process.env[key],
    })),
  ];
  return entries.map(({ key, schema, raw }) => {
    const result = parseVariable(schema, raw);
    const isSet = raw !== undefined && raw !== "";
    return {
      key,
      ok: result.ok,
      // Optional or defaulted variables that are empty are fine, but worth showing.
      note: result.ok ? (isSet ? "set" : "not set (optional / using default)") : result.problem,
    };
  });
}
