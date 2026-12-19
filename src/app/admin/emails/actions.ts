"use server";

import { isEmailTemplateId } from "@/emails";
import { emailSamples } from "@/emails/samples";
import { emailConfigured, sendEmail } from "@/lib/email";
import { requireAdmin } from "@/server/admin";
import { renderEmail } from "@/server/email-queue";

/** /admin/emails: sends the sample of a template to the admin (not through the outbox). */
export async function sendTestEmail(template: string): Promise<{ ok: string } | { error: string }> {
  const admin = await requireAdmin();
  if (!isEmailTemplateId(template)) return { error: "Unknown template." };
  if (!emailConfigured()) return { error: "Add RESEND_API_KEY to .env.local first." };
  const email = await renderEmail(template, emailSamples[template]);
  if (!email) return { error: "The sample doesn't fit the template." };
  try {
    await sendEmail({
      to: admin.email,
      subject: `[Test] ${email.subject}`,
      html: email.html,
      text: email.text,
    });
    return { ok: `Sent to ${admin.email}.` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Not sent." };
  }
}
