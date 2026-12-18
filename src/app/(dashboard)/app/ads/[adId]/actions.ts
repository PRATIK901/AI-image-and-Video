"use server";

import { z } from "zod";
import { captionEdits } from "@config/ad-style";
import { CaptionEditError, editAdCaptions } from "@/server/captions";
import { CreditError } from "@/server/credits";
import { getAppContext } from "@/server/dashboard";
import { OrchestratorError, retryVariant } from "@/server/orchestrator";

// Server actions of the ad status page (/app/ads/<id>):
//   retryAd       the Retry button of an ad that lost a part. Makes only the failed parts again
//                 (their credits are held again; the rest was kept).
//   editCaptions  saves edited caption lines and re-makes only the video (free, limited).

export type RetryResult = { ok: true } | { error: string; needsCredits?: boolean };

export async function retryAd(variantId: string): Promise<RetryResult> {
  if (!z.uuid().safeParse(variantId).success) return { error: "This ad doesn't exist." };
  const { workspace } = await getAppContext();
  try {
    await retryVariant(workspace.id, variantId);
    return { ok: true };
  } catch (error) {
    if (error instanceof CreditError && error.code === "INSUFFICIENT_CREDITS") {
      return {
        error: "You don't have enough credits to make this part again.",
        needsCredits: true,
      };
    }
    if (error instanceof OrchestratorError) {
      // a second click (or another tab) already retried it: nothing to do
      if (error.code === "NOTHING_TO_RETRY") return { ok: true };
      if (error.code === "NOT_FOUND") return { error: "This ad doesn't exist." };
    }
    console.error("Retry failed:", error);
    return { error: "Couldn't retry right now. Please try again in a minute." };
  }
}

export type EditCaptionsResult = { ok: true } | { error: string };

const editSchema = z.object({
  variantId: z.uuid(),
  // generous here (letters are counted after trimming in editAdCaptions)
  lines: z.array(z.string().max(captionEdits.maxLineChars * 2)).max(300),
});

export async function editCaptions(
  variantId: string,
  lines: string[],
): Promise<EditCaptionsResult> {
  const parsed = editSchema.safeParse({ variantId, lines });
  if (!parsed.success) return { error: "These captions can't be saved." };
  const { workspace } = await getAppContext();
  try {
    await editAdCaptions(workspace.id, parsed.data.variantId, parsed.data.lines);
    return { ok: true };
  } catch (error) {
    if (error instanceof CaptionEditError) return { error: error.message };
    console.error("Caption edit failed:", error);
    return { error: "Couldn't save the captions right now. Please try again in a minute." };
  }
}
