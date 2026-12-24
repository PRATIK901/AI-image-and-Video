import { z } from "zod";
import { feedbackConfig, inviteConfig, referralConfig } from "@config/beta";
import type { ChangelogEntry } from "@config/changelog";

// Beta program rules without network: invite / referral code formats, the feedback form's
// input and which changelog entries a person hasn't seen yet. Used by src/server/{feedback,
// invites,referrals}.ts, the /invite and /r routes and tests.

/** "  beta-2027 " → "BETA-2027"; null when it can't be an invite code. */
export function normalizeInviteCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return inviteConfig.codePattern.test(code) ? code : null;
}

/** "K7X2M9PQ" → "k7x2m9pq"; null when it can't be a referral code. */
export function normalizeReferralCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toLowerCase();
  return referralConfig.codePattern.test(code) ? code : null;
}

/** A new random referral code (8 letters / digits without look-alikes). */
export function newReferralCode(randomBytes: (size: number) => Uint8Array = cryptoBytes): string {
  const { alphabet, codeLength } = referralConfig;
  return Array.from(randomBytes(codeLength), (byte) => alphabet[byte % alphabet.length]).join("");
}

const cryptoBytes = (size: number) => crypto.getRandomValues(new Uint8Array(size));

/** The feedback form's fields (checked again on the server). */
export const feedbackSchema = z.object({
  message: z
    .string()
    .trim()
    .min(3, "Please write a few words.")
    .max(
      feedbackConfig.messageMax,
      `Please keep it under ${feedbackConfig.messageMax} characters.`,
    ),
  /** The app page it was sent from (path only). */
  page: z
    .string()
    .max(300)
    .regex(/^\/[^\s]*$/)
    .nullable()
    .catch(null),
  screenshotKey: z.string().max(300).nullable(),
});

export type FeedbackInput = z.input<typeof feedbackSchema>;

/** A new invite code made in /admin/invites. */
export const inviteCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((value) => value.toUpperCase())
    .pipe(
      z
        .string()
        .regex(
          inviteConfig.codePattern,
          "4–32 capital letters, digits or dashes (e.g. BETA-DIWALI).",
        ),
    ),
  credits: z.coerce.number().int().min(1).max(10000),
  maxUses: z.coerce.number().int().min(1).max(100000),
  /** YYYY-MM-DD, the last day it works (India time); empty = never expires. */
  expiresOn: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/)
    .transform((value) => value || null),
  note: z
    .string()
    .trim()
    .max(200)
    .transform((value) => value || null),
});

/** End of the day `date` (YYYY-MM-DD) in India (UTC+5:30), as an ISO time. */
export function endOfIndiaDay(date: string): string {
  return new Date(`${date}T23:59:59.999+05:30`).toISOString();
}

/**
 * The changelog entries to show in "What's new": the ones newer than `seenId`, and only those
 * from after the day the person joined (a new account doesn't get old news). At most `max`.
 */
export function unseenEntries(
  entries: ChangelogEntry[],
  seenId: string | null,
  joinedDate: string,
  max = 3,
): ChangelogEntry[] {
  const seenAt = seenId ? entries.findIndex((entry) => entry.id === seenId) : entries.length;
  const newer = entries.slice(0, seenAt === -1 ? 0 : seenAt);
  return newer.filter((entry) => entry.date > joinedDate).slice(0, max);
}

/** Words for the database's invite-code errors. */
export const inviteErrors: Record<string, string> = {
  INVITE_NOT_FOUND: "This invite code doesn't exist. Check the spelling.",
  INVITE_EXPIRED: "This invite code has expired.",
  INVITE_USED_UP: "This invite code has been used up.",
  INVITE_ALREADY_REDEEMED: "Your workspace already used an invite code.",
};

/** The message of a database error from redeem_invite_code(), or null if it's another error. */
export function inviteErrorMessage(databaseMessage: string): string | null {
  const code = Object.keys(inviteErrors).find((key) => databaseMessage.includes(key));
  return code ? inviteErrors[code]! : null;
}
