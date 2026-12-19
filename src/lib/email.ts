import "server-only";

import { siteConfig } from "@config/site";
import { serverEnv } from "@/lib/env";

// Transactional email through Resend's HTTP API (no SDK needed): POST https://api.resend.com/emails
// with "Authorization: Bearer <RESEND_API_KEY>" and JSON { from, to, subject, html, text }
// → { id } (checked 2026-12-19 on resend.com/docs/api-reference/emails/send-email).
// Env: RESEND_API_KEY; EMAIL_FROM (a sender on a domain verified in Resend; empty = Resend's
// test sender, which only delivers to your own Resend account's address).

export type EmailMessage = {
  to: string;
  subject: string;
  html: string;
  /** Plain-text version for email apps that don't show HTML. */
  text?: string;
};

/** Resend's test sender (works before a domain is verified; only to the account owner). */
const TEST_SENDER = "onboarding@resend.dev";

/** Sends one email and returns Resend's message id. Throws when Resend refuses it. */
export async function sendEmail(message: EmailMessage): Promise<{ id: string }> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      authorization: `Bearer ${serverEnv.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: serverEnv.EMAIL_FROM ?? `${siteConfig.name} <${TEST_SENDER}>`,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      ...(message.text && { text: message.text }),
    }),
    signal: AbortSignal.timeout(15_000),
  });
  const answer = (await response.json().catch(() => null)) as {
    id?: string;
    message?: string;
  } | null;
  if (!response.ok || !answer?.id) {
    throw new Error(`Email not sent (HTTP ${response.status}): ${answer?.message ?? "no answer"}`);
  }
  return { id: answer.id };
}

/** Text made safe to put inside HTML. */
export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
