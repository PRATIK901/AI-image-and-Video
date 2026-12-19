import "server-only";

import { blockedMessage, LLM_MAX_INPUT_CHARS, type BlockReason } from "@/lib/moderation";
import type { Json } from "@/lib/supabase/types";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { moderateText } from "@/server/llm";

// Content checks (CLAUDE.md rules 5–6) and their audit trail.
//
//   checkText(text, context)   a user's (or a model's) words before we use them: product
//                              details, script settings, hooks, image notes, creative text,
//                              captions, translations. Blocked → a polite message + an audit row.
//   checkModeration(request)   the last gate in createJob(): the prompt of every image / video
//                              job (incl. AI-written B-roll prompts) is checked before it is sent.
//   logModerationBlock(...)    one audit_log row per block ('moderation.text_blocked',
//                              'moderation.output_blocked'), for review (DOCUMENTATION.md).
//
// moderateText() errors (text model down, no key) are thrown: callers refuse and say
// "couldn't check" (moderationUnavailable), never let unchecked text through.

/** Where the text came from (stored in the audit log). */
export type ModerationSurface =
  | "product"
  | "script_settings"
  | "ad_script"
  | "hooks"
  | "image_notes"
  | "creative_text"
  | "captions"
  | "translation"
  | "job_prompt"
  | "image_output"
  | "video_output"
  | "ad_render";

export type ModerationContext = {
  surface: ModerationSurface;
  workspaceId: string;
  userId?: string | null;
  /** What the text belongs to, e.g. ("products", id). */
  target?: { table: string; id: string | null };
};

export type TextCheck =
  { allowed: true } | { allowed: false; reasons: BlockReason[]; message: string };

const EXCERPT_CHARS = 500;

/** Saves one block for review. Never throws: a failed log mustn't let the content through. */
export async function logModerationBlock(
  action: "moderation.text_blocked" | "moderation.output_blocked",
  context: ModerationContext,
  details: Record<string, unknown>,
) {
  try {
    const { error } = await createSupabaseAdminClient()
      .from("audit_log")
      .insert({
        workspace_id: context.workspaceId,
        actor_id: context.userId ?? null,
        action,
        target_table: context.target?.table ?? null,
        target_id: context.target?.id ?? null,
        details: { surface: context.surface, ...details } as { [key: string]: Json },
      });
    if (error) throw error;
  } catch (error) {
    console.error(`Couldn't log ${action}:`, error);
  }
}

/**
 * Checks text against our content rules. `what` names it in the message ("These notes").
 * Long text is checked in full, in parts of LLM_MAX_INPUT_CHARS.
 */
export async function checkText(
  text: string,
  context: ModerationContext,
  what = "This text",
): Promise<TextCheck> {
  const input = text.trim();
  if (!input) return { allowed: true };
  const parts: string[] = [];
  for (let start = 0; start < input.length; start += LLM_MAX_INPUT_CHARS) {
    parts.push(input.slice(start, start + LLM_MAX_INPUT_CHARS));
  }
  const results = await Promise.all(parts.map((part) => moderateText(part)));
  const reasons = results.flatMap((result) => result.reasons);
  if (results.every((result) => result.allowed)) return { allowed: true };

  await logModerationBlock("moderation.text_blocked", context, {
    categories: [...new Set(reasons.map((reason) => reason.category))],
    reasons,
    excerpt: input.slice(0, EXCERPT_CHARS),
  });
  return { allowed: false, reasons, message: blockedMessage(reasons, what) };
}

// ---------------------------------------------------------------------------
// the job gate (createJob / prepareJob)
// ---------------------------------------------------------------------------

export type ModerationResult = { allowed: true } | { allowed: false; reason: string };

export type ModerationRequest = {
  workspaceId: string;
  kind: string;
  input: Record<string, unknown>;
  adProjectId?: string | null;
};

/** Job kinds whose `prompt` becomes a picture or a video. */
const PROMPT_KINDS = new Set(["image", "broll"]);

/**
 * The last check before a job is sent: an image or video prompt (written by the user, a
 * template or the text model) must pass the text check. Voice-overs are the ad's script,
 * already checked at Generate / translation; the other kinds carry no free text.
 */
export async function checkModeration(request: ModerationRequest): Promise<ModerationResult> {
  const prompt = request.input.prompt;
  if (!PROMPT_KINDS.has(request.kind) || typeof prompt !== "string" || !prompt.trim()) {
    return { allowed: true };
  }
  const check = await checkText(
    prompt,
    {
      surface: "job_prompt",
      workspaceId: request.workspaceId,
      target: request.adProjectId ? { table: "ad_projects", id: request.adProjectId } : undefined,
    },
    "This prompt",
  );
  return check.allowed ? check : { allowed: false, reason: check.message };
}
