// Product analytics (PostHog) and the cookie banner: event names, what each event carries, and
// the banner's words. The code that sends events: src/server/analytics.ts (server) and
// src/lib/analytics-client.ts (browser). How to read them in PostHog: DOCUMENTATION.md →
// "Analytics and error tracking".
//
// Rules for event properties: no names, emails, phone numbers, product links, script text or
// anything typed by a user. Ids of our own rows, choices from our lists and numbers only.

/** Every event we send, with its properties. A new event goes here first. */
export type AnalyticsEvents = {
  /** First sign-in of a new account (before onboarding). */
  signup: { method: "google" | "email" };
  /** Finished onboarding (workspace created). */
  onboarding_complete: { category: string; country: string; job_role: string; trial: boolean };
  /** A product was added: from a shop link or typed in by hand. */
  product_imported: { method: "link" | "manual"; source: string | null; photos: number };
  /** "Write scripts" in the wizard worked. */
  script_generated: { language: string; length_seconds: number; hook_styles: number };
  /** "Generate" started an ad (credits held). */
  ad_generate_clicked: {
    tier: string;
    variations: number;
    credits: number;
    formats: number;
    language: string;
    template: string | null;
    trial: boolean;
  };
  /** Every version of an ad finished. */
  ad_ready: {
    /** Seconds from the order (Generate, or "more hooks" / a translation) to ready. */
    render_seconds: number;
    /** "first": the ad itself; "more": later hooks or translations added to it. */
    order: "first" | "more";
    versions: number;
    formats: number;
    tier: string | null;
  };
  /** An ad ended with at least one version that needs a retry. */
  ad_failed: { model: string; reason: string; failed_versions: number; ready_versions: number };
  /** A file was downloaded. */
  download: { kind: "video" | "ab_pack" | "image"; format: string | null };
  /** A public share link was made for an ad. */
  share: Record<string, never>;
  /** A buy button on /app/billing (plan or top-up pack). */
  upgrade_clicked: { kind: "plan" | "topup"; item: string; currency: string };
  /** A new ad draft started from a template. */
  template_used: { template: string };
  /** A plan or top-up payment was recorded (the funnel's "paid" step). */
  payment_completed: {
    kind: "plan" | "topup";
    item: string;
    amount: number;
    currency: string;
    provider: string;
  };
  /** Beta: an invite code added bonus credits. */
  invite_redeemed: { credits: number; at: "onboarding" | "billing" };
  /** Beta: a referred friend's first ad finished (sent for the friend). */
  referral_rewarded: { credits: number };
  /** Beta: the in-app feedback form was sent. */
  feedback_sent: { screenshot: boolean };
};

export type AnalyticsEvent = keyof AnalyticsEvents;

/** The cookie that remembers the visitor's choice in the banner (read by the server too). */
export const consentCookie = {
  name: "analytics_consent",
  /** How long the choice is remembered (then the banner asks again). */
  maxAgeDays: 180,
} as const;

export type ConsentChoice = "granted" | "denied";

/**
 * Set for a few minutes by signing out: the browser then forgets the signed-in person in
 * PostHog, so the next visitor on this device isn't counted as them.
 */
export const signedOutCookie = { name: "analytics_reset", maxAgeSeconds: 300 } as const;

/** Words of the cookie banner (bottom of every page until a choice is made). */
export const consentContent = {
  title: "Cookies",
  text: "We use cookies that keep you signed in. With your OK we also use PostHog analytics to see which pages and features help, without your name or email. Error reports never contain personal data.",
  accept: "Accept analytics",
  reject: "Only necessary",
  policyLink: "Privacy Policy",
  /** The footer link that opens the banner again. */
  settingsLink: "Cookie settings",
  saved: { granted: "Analytics on. Thank you!", denied: "Analytics off." },
} as const;

/** Address query values kept in page views (others are removed: they may hold a product link). */
export const keptQueryParams = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "plan",
  "template",
  "ref",
] as const;
