// Beta program: the in-app feedback form, invite codes and referral links. Credit amounts live
// in config/pricing.ts (bonusCredits); the changelog in config/changelog.ts.

export const feedbackConfig = {
  messageMax: 2000,
  title: "Send feedback",
  description: "Tell us what's broken, confusing or missing. A screenshot helps us find it faster.",
  placeholder: "What happened? What did you expect?",
  sent: "Thanks! Your feedback reached the team.",
} as const;

export const inviteConfig = {
  /** Capitals, digits and dashes (the database checks the same). */
  codePattern: /^[A-Z0-9][A-Z0-9-]{3,31}$/,
  /** How long an /invite/<code> or /r/<code> link is remembered before sign-up. */
  cookieDays: 30,
  cookies: { invite: "yb_invite", referral: "yb_ref" },
} as const;

/** Referral codes: lowercase letters and digits without look-alikes (0/o, 1/l). */
export const referralConfig = {
  codeLength: 8,
  alphabet: "abcdefghijkmnpqrstuvwxyz23456789",
  codePattern: /^[a-z0-9]{6,16}$/,
} as const;

/** Invite / referral links: /invite/BETA-2027, /r/k7x2m9pq. */
export const invitePath = (code: string) => `/invite/${encodeURIComponent(code)}`;
export const referralPath = (code: string) => `/r/${encodeURIComponent(code)}`;
