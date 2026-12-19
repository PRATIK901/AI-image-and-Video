import "server-only";

import { after } from "next/server";
import { render } from "react-email";
import { emailRules, isEmailCategoryId, type EmailCategory } from "@config/emails";
import { siteConfig } from "@config/site";
import { buildEmail, emailTemplates, type EmailProps, type EmailTemplateId } from "@/emails";
import type { EmailExtras } from "@/emails/layout";
import { emailConfigured, sendEmail } from "@/lib/email";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import { unsubscribeLinks } from "@/server/email-unsubscribe";

// Queue-safe email sending. Email must never break what the user is doing, so:
//   1. queueEmail() saves the email as a row in email_outbox (unique `key`: a webhook or cron
//      that runs twice queues it once) and returns. It never throws.
//   2. Right after the response is sent (Next.js after()), deliverEmail() claims the row,
//      renders the React Email template, sends it through Resend (Idempotency-Key = the row id)
//      and records how it went.
//   3. The crons (/api/cron/emails daily, /api/cron/sync-jobs every 5 minutes) send whatever is
//      still waiting and retry failures (10 min × tries, at most emailRules.maxAttempts).
// Without RESEND_API_KEY (local development) emails are queued and marked "skipped".

const db = () => createSupabaseAdminClient();

type Preferences = Record<"ad_updates" | "credit_alerts" | "monthly_summary", boolean> | null;

/** Does this person want this kind of email? Account emails always go out; no row = all on. */
export function wantsEmail(preferences: Preferences, category: EmailCategory): boolean {
  if (category === "account" || !preferences) return true;
  return preferences[category];
}

export type QueueEmailInput<T extends EmailTemplateId> = {
  template: T;
  props: EmailProps<T>;
  /** Unique per email, e.g. `welcome:${userId}`. The same key is queued only once. */
  key: string;
  /** Who gets it (their profile email); their email preferences are respected. */
  userId: string;
  workspaceId?: string | null;
  /** "now" (default): send right after the response. "later": the cron sends it (bulk). */
  deliver?: "now" | "later";
};

export type QueueResult = "queued" | "duplicate" | "opted-out" | "no-address" | "error";

/** Queues one email. Never throws: a problem is logged and returned as "error". */
export async function queueEmail<T extends EmailTemplateId>(
  input: QueueEmailInput<T>,
): Promise<QueueResult> {
  try {
    const template = emailTemplates[input.template];
    const props = template.schema.safeParse(input.props);
    if (!props.success) {
      console.error(`Email ${input.template} not queued: bad props`, props.error.issues[0]);
      return "error";
    }
    const { data: person, error: personError } = await db()
      .from("profiles")
      .select("email, email_preferences(ad_updates, credit_alerts, monthly_summary)")
      .eq("id", input.userId)
      .maybeSingle();
    if (personError) throw new Error(personError.message);
    if (!person?.email) return "no-address";
    if (!wantsEmail(person.email_preferences, template.category)) return "opted-out";

    const { data: rows, error } = await db()
      .from("email_outbox")
      .upsert(
        {
          dedupe_key: input.key.slice(0, 200),
          template: input.template,
          to_email: person.email,
          user_id: input.userId,
          workspace_id: input.workspaceId ?? null,
          props: props.data as { [key: string]: Json },
        },
        { onConflict: "dedupe_key", ignoreDuplicates: true },
      )
      .select("id");
    if (error) throw new Error(error.message);
    const id = rows?.[0]?.id;
    if (!id) return "duplicate";
    if (input.deliver !== "later") runAfterResponse(() => deliverEmail(id));
    return "queued";
  } catch (error) {
    console.error(`Email ${input.template} not queued:`, errorText(error));
    return "error";
  }
}

/** Runs `task` after the response (after()); outside a request (tests, scripts) right away. */
function runAfterResponse(task: () => Promise<unknown>) {
  const safe = () => task().catch((error) => console.error("Email task failed:", errorText(error)));
  try {
    after(safe);
  } catch {
    void safe();
  }
}

export type DeliveryResult = "sent" | "failed" | "skipped" | "busy";

/**
 * Sends one queued email. "busy" = another sender has it, or it was already sent / gave up.
 * Never throws.
 */
export async function deliverEmail(id: string): Promise<DeliveryResult> {
  const { data, error } = await db().rpc("claim_email", {
    p_id: id,
    p_max_attempts: emailRules.maxAttempts,
  });
  if (error) {
    console.error("Couldn't claim an email:", error.message);
    return "failed";
  }
  const row = data?.[0];
  if (!row) return "busy";

  const finish = async (
    status: "sent" | "failed" | "skipped",
    messageId?: string,
    note?: string,
  ) => {
    const { error: finishError } = await db().rpc("finish_email", {
      p_id: row.id,
      p_status: status,
      p_message_id: messageId as string,
      p_error: note as string,
    });
    if (finishError) console.error("Couldn't save how an email went:", finishError.message);
    return status;
  };

  try {
    if (!emailConfigured())
      return await finish("skipped", undefined, "Email isn't set up (RESEND_API_KEY).");
    const category = emailTemplates[row.template as EmailTemplateId]?.category;
    let extras: EmailExtras = {};
    let headers: Record<string, string> | undefined;
    if (category && isEmailCategoryId(category) && row.user_id) {
      // they may have switched it off since it was queued
      const { data: preferences } = await db()
        .from("email_preferences")
        .select("ad_updates, credit_alerts, monthly_summary")
        .eq("user_id", row.user_id)
        .maybeSingle();
      if (!wantsEmail(preferences, category)) {
        return await finish("skipped", undefined, "Switched off by the person.");
      }
      const links = unsubscribeLinks(row.user_id, category);
      extras = { unsubscribeUrl: links.page };
      headers = {
        "List-Unsubscribe": `<${links.oneClick}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      };
    }
    const email = await renderEmail(row.template, row.props, extras);
    if (!email) return await finish("skipped", undefined, "Unknown template or props.");
    const sent = await sendEmail({
      to: row.to_email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: siteConfig.supportEmail,
      headers,
      idempotencyKey: `email-${row.id}`,
    });
    return await finish("sent", sent.id);
  } catch (error) {
    console.error(`Email ${row.template} not sent (try ${row.attempts}):`, errorText(error));
    return await finish("failed", undefined, errorText(error));
  }
}

/** The subject, HTML and plain text of a template, or null when the props don't fit. */
export async function renderEmail(template: string, props: unknown, extras: EmailExtras = {}) {
  const email = buildEmail(template, props, extras);
  if (!email) return null;
  const [html, text] = await Promise.all([
    render(email.element),
    render(email.element, { plainText: true }),
  ]);
  return { subject: email.subject, html, text };
}

/** Sends emails that are waiting or failed earlier (the crons). Never throws. */
export async function drainEmails(limit: number) {
  const counts = { sent: 0, failed: 0, skipped: 0, busy: 0 };
  try {
    const { data, error } = await db().rpc("due_emails", {
      p_limit: limit,
      p_max_attempts: emailRules.maxAttempts,
    });
    if (error) throw new Error(error.message);
    for (const [index, { id }] of (data ?? []).entries()) {
      if (index > 0) await new Promise((resolve) => setTimeout(resolve, emailRules.pauseMs));
      counts[await deliverEmail(id)] += 1;
    }
  } catch (error) {
    console.error("Sending waiting emails failed:", errorText(error));
  }
  return counts;
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));
