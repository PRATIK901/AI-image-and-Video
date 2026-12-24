import "server-only";

import { after } from "next/server";
import { adminConfig, adminHref } from "@config/admin";
import { siteConfig } from "@config/site";
import { escapeHtml, sendEmail } from "@/lib/email";
import { serverEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { contactSchema, type ContactInput } from "@/lib/validation/contact";
import { contactSlowDown } from "@/server/rate-limit";

// The public /contact form: re-checks the message (same rules as the form), limits it per IP and
// sender address, saves it in `contact_messages` and emails the team (ADMIN_EMAIL, Reply-To =
// the visitor) after the response. The saved row means a failed email never loses a message:
// read them all in /admin/messages.

const db = () => createSupabaseAdminClient();

export type ContactResult = { ok: true } | { error: string };

/**
 * Sends a contact message. `trap` is a hidden field people never see: when a bot fills it in,
 * we answer "sent" without saving anything.
 */
export async function sendContactMessage(
  input: ContactInput,
  trap: string | null = null,
): Promise<ContactResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  if (trap?.trim()) return { ok: true };
  const message = parsed.data;

  const busy = await contactSlowDown(message.email);
  if (busy) return { error: busy.message };

  const { data, error } = await db()
    .from("contact_messages")
    .insert({
      name: message.name,
      email: message.email,
      company: message.company || null,
      topic: message.topic,
      message: message.message,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Contact message not saved:", error.message);
    return { error: "Couldn't send your message. Please try again, or email us." };
  }

  after(async () => {
    try {
      // built here: a missing ADMIN_EMAIL must not turn a saved message into an error
      await sendEmail(contactEmail({ id: data.id, ...message }));
    } catch (cause) {
      // still saved: it shows in /admin/messages
      console.error(`Contact message ${data.id}: admin email failed`, cause);
    }
  });
  return { ok: true };
}

/** The team's email about a new message: press Reply to answer the visitor. */
export function contactEmail(message: ContactInput & { id: string }) {
  const lines = [
    `From: ${message.name} <${message.email}>`,
    `Brand or company: ${message.company || "not given"}`,
    `Topic: ${message.topic}`,
    `All messages: ${new URL(adminHref("messages"), siteConfig.url)}`,
  ];
  return {
    to: serverEnv.ADMIN_EMAIL,
    replyTo: message.email,
    subject: `[${siteConfig.name}] Contact: ${message.topic} — ${message.name}`,
    text: `${message.message}\n\n${lines.join("\n")}\nMessage id: ${message.id}`,
    html: `<p style="white-space:pre-line">${escapeHtml(message.message)}</p><ul>${lines
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("")}</ul>`,
  };
}

// ---------- /admin/messages (call only after requireAdmin()) ----------

export const contactFilters = { new: "To answer", done: "Done", all: "All" } as const;
export type ContactFilter = keyof typeof contactFilters;
export const isContactFilter = (value: unknown): value is ContactFilter =>
  typeof value === "string" && value in contactFilters;

/** One page of contact messages, newest first. */
export async function listContactMessages(filter: ContactFilter, page: number) {
  const size = adminConfig.pageSize;
  const from = page * size;
  let query = db()
    .from("contact_messages")
    .select("id, name, email, company, topic, message, status, created_at")
    .order("created_at", { ascending: false })
    .range(from, from + size);
  if (filter !== "all") query = query.eq("status", filter);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't list contact messages: ${error.message}`);
  return { rows: data.slice(0, size), hasMore: data.length > size };
}

export type AdminContactMessage = Awaited<ReturnType<typeof listContactMessages>>["rows"][number];

/** Marks a message answered (or back to "to answer"). false = it doesn't exist. */
export async function setContactStatus(id: string, status: "new" | "done") {
  const { data, error } = await db()
    .from("contact_messages")
    .update({ status })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Couldn't update the message: ${error.message}`);
  return Boolean(data);
}
