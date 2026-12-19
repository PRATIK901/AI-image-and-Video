import "server-only";

import { captionEdits } from "@config/ad-style";
import { readCaptions } from "@/lib/captions";
import type { CaptionCue } from "@/lib/generation-inputs";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import { checkText } from "@/server/moderation";

// Editing the captions of a finished ad: the user changes the text of its caption lines, and
// only the assembly runs again (the render worker, every format) — no AI, no credits, at most
// captionEdits.maxRerenders times per ad. Timing stays: each line keeps its start and end, and
// unchanged lines keep their exact word times. An emptied line is left out.
//
// The lines come from the last render (the worker saves them; the callback copies them onto
// the ad: ad_variants.captions). Saving + queueing happens in one Postgres function
// (rerender_ad_captions), so two clicks can't re-render twice.

export type CaptionEditErrorCode =
  | "NOT_FOUND"
  | "NOT_READY"
  | "NO_CAPTIONS"
  | "LINES_CHANGED"
  | "NOTHING_CHANGED"
  | "TOO_LONG"
  | "BLOCKED"
  | "LIMIT";

export class CaptionEditError extends Error {
  constructor(
    message: string,
    readonly code: CaptionEditErrorCode,
  ) {
    super(message);
    this.name = "CaptionEditError";
  }
}

/** The new caption lines: changed text loses its word times (spread over the line's time). */
export function editedCues(cues: CaptionCue[], texts: string[]): CaptionCue[] {
  if (texts.length !== cues.length) {
    throw new CaptionEditError(
      "The captions changed meanwhile. Reload the page and try again.",
      "LINES_CHANGED",
    );
  }
  return cues.flatMap((cue, index) => {
    const text = texts[index].replace(/\s+/g, " ").trim();
    if (!text) return [];
    if (text.length > captionEdits.maxLineChars) {
      throw new CaptionEditError(
        `Line ${index + 1} is too long (at most ${captionEdits.maxLineChars} letters).`,
        "TOO_LONG",
      );
    }
    return [text === cue.text ? cue : { text, start: cue.start, end: cue.end }];
  });
}

/** Saves edited caption lines and puts the ad back in the render queue. */
export async function editAdCaptions(
  workspaceId: string,
  variantId: string,
  texts: string[],
  userId: string | null = null,
) {
  const db = createSupabaseAdminClient();
  const { data: variant } = await db
    .from("ad_variants")
    .select("id, status, captions, caption_rerenders")
    .eq("id", variantId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
  if (!variant) throw new CaptionEditError("This ad doesn't exist.", "NOT_FOUND");
  if (variant.status !== "ready") {
    throw new CaptionEditError("Wait until this ad is ready to edit its captions.", "NOT_READY");
  }
  if (variant.caption_rerenders >= captionEdits.maxRerenders) {
    throw new CaptionEditError(
      `You've re-made this ad's captions ${captionEdits.maxRerenders} times, the most for one ad.`,
      "LIMIT",
    );
  }
  const cues = readCaptions(variant.captions);
  if (!cues) throw new CaptionEditError("This ad has no captions to edit.", "NO_CAPTIONS");

  const next = editedCues(cues, texts);
  const changed = next.filter((cue) => !cues.includes(cue));
  if (changed.length === 0 && next.length === cues.length) {
    throw new CaptionEditError("Nothing changed.", "NOTHING_CHANGED");
  }
  // the user's own words go on the video: same check as scripts (rule 6)
  const check = await checkText(
    changed.map((cue) => cue.text).join("\n"),
    { surface: "captions", workspaceId, userId, target: { table: "ad_variants", id: variantId } },
    "These captions",
  );
  if (!check.allowed) throw new CaptionEditError(check.message, "BLOCKED");

  const { error } = await db.rpc("rerender_ad_captions", {
    p_variant_id: variantId,
    p_cues: next as unknown as Json,
    p_max_rerenders: captionEdits.maxRerenders,
  });
  if (error?.message.includes("NOT_READY")) {
    throw new CaptionEditError("Wait until this ad is ready to edit its captions.", "NOT_READY");
  }
  if (error?.message.includes("RERENDER_LIMIT")) {
    throw new CaptionEditError("This ad can't be re-made again.", "LIMIT");
  }
  if (error) throw new Error(`Couldn't save the captions: ${error.message}`);
}
