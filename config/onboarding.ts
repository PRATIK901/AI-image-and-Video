// Words and choices for sign-in (/login, /signup) and the 3-step onboarding (/onboarding).
// The ids here are stored in the database (profiles.job_role, workspaces.category,
// declarations.kind) — don't rename an id once people have used it.

import { siteConfig, type NavLink } from "@config/site";

const { links } = siteConfig;

/**
 * Digits in the emailed sign-in code. MUST match Supabase → Authentication → Sign In / Providers
 * → Email → "Email OTP length" (new Supabase projects default to 8; we set it to 6).
 */
export const otpLength = 6;

export const authContent = {
  login: {
    title: "Welcome back",
    description: "Log in to make and manage your AI video ads.",
  },
  signup: {
    title: "Create your free account",
    description: "Turn a product link into scroll-stopping video ads in minutes.",
  },
  google: "Continue with Google",
  emailLabel: "Work email",
  emailPlaceholder: "you@brand.com",
  sendCode: "Email me a code",
  codeLabel: `${otpLength}-digit code`,
  codeSentTo: `We sent a ${otpLength}-digit code to`,
  verify: "Verify and continue",
  resend: "Send a new code",
  changeEmail: "Use a different email",
  // Cloudflare Turnstile check above "Email me a code" (only when the site key is set)
  captchaNeeded: "Please finish the quick check above, then try again.",
  captchaFailed:
    "The quick “are you human” check didn't work or ran out of time. Please try it again.",
  // Right-hand panel with the looping sample ads
  panelTitle: "Real-looking ads. AI presenters. Made in minutes.",
  panelNote: "Every sample is AI-generated and labelled as such.",
};

export const jobRoles = [
  { id: "brand_owner", label: "Brand owner", description: "I run or founded a D2C brand" },
  { id: "marketer", label: "Marketer", description: "I make ads for my company" },
  { id: "agency", label: "Agency", description: "I make ads for clients" },
] as const;

export const categories = [
  { id: "beauty_skincare", label: "Beauty & skincare" },
  { id: "fashion", label: "Fashion & apparel" },
  { id: "food_beverage", label: "Food & beverage" },
  { id: "electronics", label: "Gadgets & electronics" },
  { id: "home_living", label: "Home & living" },
  { id: "jewellery_accessories", label: "Jewellery & accessories" },
  { id: "health_wellness", label: "Health & wellness" },
  { id: "baby_kids", label: "Baby & kids" },
  { id: "other", label: "Something else" },
] as const;

/** Country decides the default currency (INR for India, USD elsewhere). "ZZ" = other. */
export const countries = [
  { code: "IN", name: "India" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "SG", name: "Singapore" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "QA", name: "Qatar" },
  { code: "KW", name: "Kuwait" },
  { code: "OM", name: "Oman" },
  { code: "BH", name: "Bahrain" },
  { code: "MY", name: "Malaysia" },
  { code: "ID", name: "Indonesia" },
  { code: "PH", name: "Philippines" },
  { code: "TH", name: "Thailand" },
  { code: "BD", name: "Bangladesh" },
  { code: "NP", name: "Nepal" },
  { code: "LK", name: "Sri Lanka" },
  { code: "NZ", name: "New Zealand" },
  { code: "DE", name: "Germany" },
  { code: "FR", name: "France" },
  { code: "NL", name: "Netherlands" },
  { code: "IE", name: "Ireland" },
  { code: "ZA", name: "South Africa" },
  { code: "NG", name: "Nigeria" },
  { code: "KE", name: "Kenya" },
  { code: "ZZ", name: "Other country" },
] as const;

export type DeclarationField = "acceptAiContent" | "acceptAcceptableUse";

/**
 * What users must accept in step 3 (stored in the `declarations` table with this version).
 * When a policy changes, update the text and set a new version (the date of the change).
 */
export const declarations: {
  kind: string;
  version: string;
  field: DeclarationField;
  text: string;
  link: NavLink;
}[] = [
  {
    kind: "ai_content",
    version: "2026-12-17",
    field: "acceptAiContent",
    text: `I understand that everything ${siteConfig.name} makes is AI-generated. I will keep the AI labels, won't present AI content as real, and will only upload photos and material I have the rights to use.`,
    link: links.aiContentPolicy,
  },
  {
    kind: "acceptable_use",
    version: "2026-12-17",
    field: "acceptAcceptableUse",
    text: "I agree to the Acceptable Use Policy: no real person's face, voice or name without written consent, no misleading health, income or product claims, and nothing hateful or illegal.",
    link: links.acceptableUse,
  },
];

export const onboardingContent = {
  title: "Set up your workspace",
  steps: [
    { title: "About you", description: "So we can personalise your ads." },
    { title: "Your market", description: "Sets your currency and ad ideas." },
    { title: "Before you start", description: "Two quick promises about AI content." },
  ],
  back: "Back",
  next: "Continue",
  finish: "Create my workspace",
  finishing: "Setting up…",
  failed: "We couldn't finish setting up your workspace. Please try again.",
  // When the free trial is refused (config/limits.ts, complete_onboarding)
  readyTitle: "Your workspace is ready",
  trialRefused: {
    already_used:
      "The free trial was already used with this email or Google account, so this workspace starts without free credits. Choose a plan to start making ads.",
    ip_limit: `We've given several free trials from this internet connection today, so this workspace starts without free credits. Choose a plan, or write to ${siteConfig.supportEmail} if you think this is a mistake.`,
  },
  continue: "Go to my workspace",
};
