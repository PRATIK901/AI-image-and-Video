import "server-only";

import { after } from "next/server";
import { adminConfig, adminHref } from "@config/admin";
import { siteConfig } from "@config/site";
import { feedbackSchema, type FeedbackInput } from "@/lib/beta";
import { escapeHtml, sendEmail } from "@/lib/email";
import { serverEnv } from "@/lib/env";
import { deleteObject, getObjectInfo, getPublicUrl } from "@/lib/r2";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { checkUploadFile, isUploadKeyOf } from "@/lib/uploads";
import { track } from "@/server/analytics";
import { getAppContext } from "@/server/dashboard";
import { slowDownFor } from "@/server/rate-limit";

// The in-app "Send feedback" form: saves the message (+ optional screenshot) in `feedback` and
// emails the team (ADMIN_EMAIL) after the response. Read and close them in /admin/feedback.

const db = () => createSupabaseAdminClient();

export type FeedbackResult = { ok: true } | { error: string };

/** Saves feedback from the signed-in user's current workspace. */
export async function sendFeedback(
  input: FeedbackInput,
  userAgent: string | null,
): Promise<FeedbackResult> {
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Please check the form." };
  const { message, page, screenshotKey } = parsed.data;

  const busy = await slowDownFor("feedback");
  if (busy) return { error: busy };
  const { user, workspace } = await getAppContext();

  // The key comes from the browser: it must be this workspace's screenshot, and the stored
  // file must really be a small picture.
  if (screenshotKey) {
    if (!isUploadKeyOf(screenshotKey, workspace.id, "feedbackScreenshot")) {
      return { error: "This screenshot doesn't belong to your workspace." };
    }
    const stored = await getObjectInfo(screenshotKey).catch((cause: unknown) => {
      console.error("Feedback screenshot check failed:", cause);
      return "unavailable" as const;
    });
    if (stored === "unavailable") {
      return { error: "File storage isn't available right now. Please try again later." };
    }
    if (!stored) return { error: "The screenshot didn't arrive. Please attach it again." };
    const problem = checkUploadFile("feedbackScreenshot", {
      type: stored.contentType ?? "",
      size: stored.size,
    });
    if (problem) {
      await deleteObject(screenshotKey).catch(() => undefined);
      return { error: problem };
    }
  }

  const { data, error } = await db()
    .from("feedback")
    .insert({
      workspace_id: workspace.id,
      user_id: user.id,
      message,
      page,
      screenshot_key: screenshotKey,
      user_agent: userAgent?.slice(0, 500) ?? null,
    })
    .select("id")
    .single();
  if (error) {
    console.error("Feedback not saved:", error.message);
    return { error: "Couldn't send your feedback. Please try again." };
  }

  await track({
    event: "feedback_sent",
    userId: user.id,
    properties: { screenshot: Boolean(screenshotKey) },
  });
  after(async () => {
    try {
      // built here: a missing ADMIN_EMAIL must not turn saved feedback into an error
      const email = feedbackEmail({
        id: data.id,
        message,
        page,
        from: user.email,
        workspaceName: workspace.name,
        screenshotUrl: screenshotKey ? getPublicUrl(screenshotKey) : null,
      });
      await sendEmail(email);
    } catch (cause) {
      console.error(`Feedback ${data.id}: admin email failed`, cause);
    }
  });
  return { ok: true };
}

/** The team's email about new feedback (plain facts; the full list is in /admin/feedback). */
export function feedbackEmail(feedback: {
  id: string;
  message: string;
  page: string | null;
  from: string;
  workspaceName: string;
  screenshotUrl: string | null;
}) {
  const lines = [
    `From: ${feedback.from} (${feedback.workspaceName})`,
    `Page: ${feedback.page ?? "unknown"}`,
    `Screenshot: ${feedback.screenshotUrl ?? "none"}`,
    `All feedback: ${new URL(adminHref("feedback"), siteConfig.url)}`,
  ];
  const preview = feedback.message.slice(0, 60).replace(/\s+/g, " ");
  return {
    to: serverEnv.ADMIN_EMAIL,
    subject: `[${siteConfig.name}] Feedback: ${preview}${feedback.message.length > 60 ? "…" : ""}`,
    text: `${feedback.message}\n\n${lines.join("\n")}\nFeedback id: ${feedback.id}`,
    html: `<p style="white-space:pre-line">${escapeHtml(feedback.message)}</p><ul>${lines
      .map((line) => `<li>${escapeHtml(line)}</li>`)
      .join("")}</ul>`,
  };
}

// ---------- /admin/feedback (call only after requireAdmin()) ----------

export const feedbackFilters = { new: "To read", done: "Done", all: "All" } as const;
export type FeedbackFilter = keyof typeof feedbackFilters;
export const isFeedbackFilter = (value: unknown): value is FeedbackFilter =>
  typeof value === "string" && value in feedbackFilters;

/** One page of feedback, newest first, with the sender's email and the screenshot's address. */
export async function listFeedback(filter: FeedbackFilter, page: number) {
  const size = adminConfig.pageSize;
  const from = page * size;
  let query = db()
    .from("feedback")
    .select(
      "id, message, page, screenshot_key, user_agent, status, created_at, workspace_id, workspaces(name), profiles(email)",
    )
    .order("created_at", { ascending: false })
    .range(from, from + size);
  if (filter !== "all") query = query.eq("status", filter);
  const { data, error } = await query;
  if (error) throw new Error(`Couldn't list feedback: ${error.message}`);
  return {
    rows: data.slice(0, size).map((row) => ({
      ...row,
      screenshotUrl: row.screenshot_key ? getPublicUrl(row.screenshot_key) : null,
    })),
    hasMore: data.length > size,
  };
}

export type AdminFeedback = Awaited<ReturnType<typeof listFeedback>>["rows"][number];

/** Marks feedback done (or back to "to read"). Returns its workspace, for the audit log. */
export async function setFeedbackStatus(id: string, status: "new" | "done") {
  const { data, error } = await db()
    .from("feedback")
    .update({ status })
    .eq("id", id)
    .select("workspace_id")
    .maybeSingle();
  if (error) throw new Error(`Couldn't update the feedback: ${error.message}`);
  return data;
}
