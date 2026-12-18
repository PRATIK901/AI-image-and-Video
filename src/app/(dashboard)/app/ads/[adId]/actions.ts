"use server";

import { z } from "zod";
import { CreditError } from "@/server/credits";
import { getAppContext } from "@/server/dashboard";
import { OrchestratorError, retryVariant } from "@/server/orchestrator";

// Server action of the ad status page (/app/ads/<id>): the Retry button of an ad that lost a
// part. Makes only the failed parts again (their credits are held again; the rest was kept).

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
