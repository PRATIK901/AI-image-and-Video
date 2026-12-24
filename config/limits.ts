import type { PlanId } from "@config/pricing";

// ---------------------------------------------------------------------------
// Abuse limits: how often people may use the expensive buttons, sign-in codes and free trials.
// Checked on the server by src/server/rate-limit.ts (Upstash Redis) and, for trials, by the
// database (complete_onboarding). Credits still decide what anyone can afford: these limits
// only stop floods (scripts, bots, many accounts).
// ---------------------------------------------------------------------------

/** "trial" = no paid plan yet; otherwise the workspace's plan (config/pricing.ts). */
export type LimitTier = "trial" | PlanId;

export type RateAction =
  "generate" | "script" | "import" | "upload" | "feedback" | "redeem" | "export";

export type RateRule = {
  /** Shown in the "slow down" message: "You've <did> a lot in the last hour." */
  did: string;
  windowSeconds: number;
  /** Per signed-in user, by the current workspace's plan. */
  perUser: Record<LimitTier, number>;
  /** Per IP address (people in one office share an IP, so this is the highest). */
  perIp: number;
};

const HOUR = 60 * 60;

export const rateLimits: Record<RateAction, RateRule> = {
  // Everything that spends credits: Generate, retry, more hooks, translations, image sets,
  // background remove / upscale, animate.
  generate: {
    did: "started a lot of ads and images",
    windowSeconds: HOUR,
    perUser: { trial: 10, starter: 40, growth: 80, agency: 150 },
    perIp: 300,
  },
  // The free text model: write scripts, new hooks, translate a script, and the content check of
  // words people save (products, caption edits, creatives).
  script: {
    did: "written a lot of scripts",
    windowSeconds: HOUR,
    perUser: { trial: 30, starter: 120, growth: 240, agency: 480 },
    perIp: 600,
  },
  // "Import from a link" (reads someone else's website).
  import: {
    did: "imported a lot of products",
    windowSeconds: HOUR,
    perUser: { trial: 10, starter: 40, growth: 80, agency: 150 },
    perIp: 200,
  },
  // File uploads (product photos, logos, creatives).
  upload: {
    did: "uploaded a lot of files",
    windowSeconds: HOUR,
    perUser: { trial: 60, starter: 300, growth: 600, agency: 1000 },
    perIp: 1500,
  },
  // "Send feedback" in the app (each one emails the team).
  feedback: {
    did: "sent a lot of feedback",
    windowSeconds: HOUR,
    perUser: { trial: 10, starter: 20, growth: 30, agency: 40 },
    perIp: 60,
  },
  // Invite codes typed in (stops guessing codes).
  redeem: {
    did: "tried a lot of invite codes",
    windowSeconds: HOUR,
    perUser: { trial: 10, starter: 12, growth: 15, agency: 20 },
    perIp: 30,
  },
  // "Download my data" (streams every file of the account: heavy).
  export: {
    did: "downloaded your data a lot",
    windowSeconds: HOUR,
    perUser: { trial: 3, starter: 5, growth: 8, agency: 10 },
    perIp: 20,
  },
};

/**
 * The public contact form (visitors aren't signed in): per IP and per sender address. Each
 * message is saved and emailed to the team, so keep these low.
 */
export const contactLimits = {
  windowSeconds: HOUR,
  perIp: 5,
  /** Messages from one email address. */
  perEmail: 3,
} as const;

/** "Send code" on the sign-in form (Supabase also has its own email limits). */
export const signInLimits = {
  windowSeconds: HOUR,
  perIp: 10,
  /** Codes to one email address. */
  perEmail: 5,
} as const;

/**
 * Free trials. One per person (email, with Gmail dots and "+tags" ignored, and Google account),
 * and at most `perIpPerDay` new trial workspaces from one IP address in 24 hours. Passed to the
 * database function complete_onboarding(), which counts the earlier trials (trial_claims).
 */
export const trialLimits = {
  perIpPerDay: 3,
} as const;
