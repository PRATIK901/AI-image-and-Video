// ---------------------------------------------------------------------------
// Emails: which kinds people can switch off, and the sending rules (src/server/email-queue.ts,
// templates in src/emails). The database has the same switches (table email_preferences):
// a new category needs a column there too (new migration).
// ---------------------------------------------------------------------------

/**
 * Emails people can switch off in /app/settings (and with the link in each email).
 * "account" emails always go out: welcome, plan activated / payments (and the sign-in codes,
 * which Supabase sends).
 */
export const emailCategories = [
  {
    id: "ad_updates",
    label: "Ad updates",
    description: "When an ad is ready to download, or a part of it needs a retry.",
  },
  {
    id: "credit_alerts",
    label: "Low credits",
    description: "When your balance drops below one standard ad (at most once a week).",
  },
  {
    id: "monthly_summary",
    label: "Monthly summary",
    description: "On the 1st: what you made last month, credits used and what's left.",
  },
] as const;

export type EmailCategoryId = (typeof emailCategories)[number]["id"];
export type EmailCategory = EmailCategoryId | "account";

export const isEmailCategoryId = (value: string): value is EmailCategoryId =>
  emailCategories.some((category) => category.id === value);

export const emailRules = {
  /** Tries per email before it is given up (each failure waits 10 min × tries). */
  maxAttempts: 5,
  /** Emails the cron sends per run (Resend allows 10 a second; we send ~8). */
  batchPerCron: 200,
  /** Emails each 5-minute job cron run also sends (catches anything after() missed). */
  batchPerJobCron: 20,
  /** Pause between two emails in a batch, in ms. */
  pauseMs: 125,
  /** The low-credit email at most once per this many days per workspace. */
  lowCreditEveryDays: 7,
  /** The monthly summary is queued on these days of the month (India time), in case a run fails. */
  monthlySummaryDays: [1, 2, 3],
} as const;

/** Texts of the email preferences panel and the unsubscribe page. */
export const emailPreferencesContent = {
  title: "Email preferences",
  description: "Choose which emails we send you. These settings are for you only, not your team.",
  alwaysOn:
    "Account emails always arrive: sign-in codes, your welcome email and plan or payment confirmations.",
  saved: "Email preferences saved.",
  unsubscribe: {
    title: "Stop these emails?",
    confirm: "Unsubscribe",
    done: "Done. You won't get these emails any more. You can switch them back on in Settings.",
    invalid: "This unsubscribe link isn't valid. Open Settings → Email preferences instead.",
  },
};
