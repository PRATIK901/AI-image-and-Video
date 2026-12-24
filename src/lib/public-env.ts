// ---------------------------------------------------------------------------
// Public environment variables (NEXT_PUBLIC_…), safe in the browser.
//
//   import { publicEnv } from "@/lib/public-env";   // in code that runs in the browser
//   import { publicEnv } from "@/lib/env";          // on the server (same object)
//
// Checked with a few plain rules instead of zod: almost every page reads the site address
// (config/site.ts), and zod would add ~25 kB and ~140 ms of phone time to each of them.
// Server secrets, their zod checks and `checkEnv()` live in env.ts.
// ---------------------------------------------------------------------------

/** How one public variable is checked. Empty = missing. */
type Rule = {
  kind: "url" | "text";
  /** Value when it is missing (it is then never "missing"). */
  fallback?: string;
  optional?: boolean;
  startsWith?: string;
};

/** Public: sent to the browser. Never put secrets here. */
const publicRules = {
  NEXT_PUBLIC_APP_URL: { kind: "url", fallback: "http://localhost:3000" },
  NEXT_PUBLIC_SUPABASE_URL: { kind: "url" },
  NEXT_PUBLIC_SUPABASE_ANON_KEY: { kind: "text" },
  // Optional: leave empty to switch the service off.
  NEXT_PUBLIC_SENTRY_DSN: { kind: "url", optional: true },
  NEXT_PUBLIC_POSTHOG_KEY: { kind: "text", optional: true, startsWith: "phc_" },
  NEXT_PUBLIC_POSTHOG_HOST: { kind: "url", fallback: "https://us.i.posthog.com" },
  // Cloudflare Turnstile ("are you human" check) on the email sign-in form. Empty = no check.
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: { kind: "text", optional: true },
} as const satisfies Record<string, Rule>;

type PublicKey = keyof typeof publicRules;

// Next.js only copies NEXT_PUBLIC_ values into browser code when each one is
// written out in full like this (process.env[name] would NOT work in the browser).
const publicValues: Record<PublicKey, string | undefined> = {
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
  NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
};

/** The outcome of checking one variable: its value, or a message for humans. */
export type EnvCheck<T = unknown> = { ok: true; value: T } | { ok: false; problem: string };

/** new URL() rather than URL.canParse(): older iPhones (before iOS 17) lack it, and every page
 *  reads publicEnv, so a crash here would break the whole site for them. */
function isUrl(value: string) {
  try {
    new URL(value);
    return true;
  } catch {
    return false;
  }
}

function checkRule(rule: Rule, raw: string | undefined): EnvCheck<string | undefined> {
  // An empty line like "FAL_KEY=" in .env.local counts as missing.
  const value = raw === "" ? undefined : raw;
  if (value === undefined) {
    if (rule.fallback !== undefined) return { ok: true, value: rule.fallback };
    return rule.optional ? { ok: true, value: undefined } : { ok: false, problem: "it is missing" };
  }
  if (rule.kind === "url" && !isUrl(value)) return { ok: false, problem: "Invalid URL" };
  if (rule.startsWith && !value.startsWith(rule.startsWith)) {
    return { ok: false, problem: `should start with ${rule.startsWith}` };
  }
  return { ok: true, value };
}

/** Builds an object whose properties are checked when they are read. */
export function lazyEnv<Env extends object>(
  keys: readonly string[],
  check: (key: string) => EnvCheck,
  serverOnly: boolean,
): Env {
  return new Proxy({} as Env, {
    get(_target, key) {
      if (typeof key !== "string" || !keys.includes(key)) return undefined;
      if (serverOnly && typeof window !== "undefined") {
        throw new Error(`${key} is a server-only secret and cannot be used in the browser.`);
      }
      const result = check(key);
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

export const publicKeys = Object.keys(publicRules) as PublicKey[];

/** Checks one public variable (used by publicEnv and by checkEnv() in env.ts). */
export const checkPublicVariable = (key: PublicKey) =>
  checkRule(publicRules[key], publicValues[key]);

/** The raw value, to tell "set" from "not set" in `npm run env:check`. */
export const rawPublicValue = (key: PublicKey) => publicValues[key];

type PublicEnv = {
  readonly [K in PublicKey]: (typeof publicRules)[K] extends { optional: true }
    ? string | undefined
    : string;
};

export const publicEnv = lazyEnv<PublicEnv>(
  publicKeys,
  (key) => checkPublicVariable(key as PublicKey),
  false,
);
