import { z } from "zod";
import {
  checkPublicVariable,
  lazyEnv,
  publicKeys,
  rawPublicValue,
  type EnvCheck,
} from "./public-env.ts";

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
//
// The public variables and lazyEnv() live in public-env.ts (plain checks, no zod). Browser code
// imports publicEnv from "@/lib/public-env", so it doesn't download the zod used here.
// ---------------------------------------------------------------------------

type Schema = Record<string, z.ZodType>;

const secret = z.string().min(32, "must be at least 32 random characters");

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
  // Optional: upload source maps to Sentry when the app is built (readable error locations).
  // All three empty = no upload (errors are still reported, with minified locations).
  SENTRY_AUTH_TOKEN: z
    .string()
    .regex(/^sntry[su]_/, "should start with sntrys_ (or sntryu_)")
    .optional(),
  SENTRY_ORG: z.string().min(1).optional(),
  SENTRY_PROJECT: z.string().min(1).optional(),
  // End-to-end tests ONLY (e2e/, GitHub Actions): every call to an outside service (fal,
  // OpenRouter, R2, shop pages) goes to the fake server at this address on the same machine.
  // Never set it anywhere else: on Vercel it is refused.
  E2E_FAKE_SERVICES_URL: z
    .url()
    .refine(
      (value) => /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(value),
      "must be http://127.0.0.1:<port> (a fake server on this machine)",
    )
    .refine(() => !process.env.VERCEL, "is only for end-to-end tests, never on Vercel")
    .optional(),
} satisfies Schema;

type ServerKey = keyof typeof serverSchema;
type ServerEnv = { readonly [K in ServerKey]: z.output<(typeof serverSchema)[K]> };

/** Checks one server variable with zod. Returns its value, or a message for humans. */
function parseVariable(schema: z.ZodType, raw: string | undefined): EnvCheck {
  // An empty line like "FAL_KEY=" in .env.local counts as missing.
  const value = raw === "" ? undefined : raw;
  const result = schema.safeParse(value);
  if (result.success) return { ok: true, value: result.data };
  const problem = value === undefined ? "it is missing" : result.error.issues[0]?.message;
  return { ok: false, problem: problem ?? "it is not valid" };
}

const checkServerVariable = (key: ServerKey) => parseVariable(serverSchema[key], process.env[key]);

export { publicEnv } from "./public-env.ts";
export const serverEnv = lazyEnv<ServerEnv>(
  Object.keys(serverSchema),
  (key) => checkServerVariable(key as ServerKey),
  true,
);

/** Checks every variable at once. Used by "npm run env:check". */
export function checkEnv() {
  const entries = [
    ...publicKeys.map((key) => ({
      key,
      raw: rawPublicValue(key),
      check: checkPublicVariable(key),
    })),
    ...(Object.keys(serverSchema) as ServerKey[]).map((key) => ({
      key,
      raw: process.env[key],
      check: checkServerVariable(key),
    })),
  ];
  return entries.map(({ key, raw, check }) => {
    const isSet = raw !== undefined && raw !== "";
    return {
      key,
      ok: check.ok,
      // Optional or defaulted variables that are empty are fine, but worth showing.
      note: check.ok ? (isSet ? "set" : "not set (optional / using default)") : check.problem,
    };
  });
}
