import "server-only";

import { randomUUID } from "node:crypto";
import { languageById } from "@config/scripts";
import { selectedHooks, type AdDraft } from "@/lib/ad-draft";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// The ad orchestrator: turns a finished create-ad draft into ads and (Prompt 28) starts the AI
// work for them. Called by generateAd() in src/app/(dashboard)/app/create/actions.ts after it
// has checked the draft, the price, the balance and the script's content.
//
// Now (Prompt 27): marks the project active (once: a second click finds it no longer a draft)
// and saves one ad per chosen hook, status "queued": the first is the main ad ("original"),
// the others are its hook variations. Next (Prompt 28): reserve the credits and create the
// jobs (voice, presenter, B-roll) with createJob(), then the render tasks.

export type AdGenerationOrder = {
  workspaceId: string;
  userId: string;
  /** The draft's ad_projects row. */
  projectId: string;
  /** A complete draft (draftProblems() found nothing). */
  draft: AdDraft;
  /** Free-trial ads carry a watermark. */
  watermarked: boolean;
};

export class OrchestratorError extends Error {
  constructor(
    message: string,
    readonly code: "NOT_READY" | "ALREADY_STARTED" | "SAVE_FAILED",
  ) {
    super(message);
    this.name = "OrchestratorError";
  }
}

/** Starts making the ad. Returns the ids of the ads it created (main ad first). */
export async function startAdGeneration(order: AdGenerationOrder) {
  const { draft } = order;
  const script = draft.script;
  const hooks = selectedHooks(script);
  if (!script || hooks.length === 0 || !draft.presenterId || !draft.voiceId) {
    throw new OrchestratorError("This draft isn't finished.", "NOT_READY");
  }
  const db = createSupabaseAdminClient();

  // draft → active, only once (a double click or a second tab finds it already started)
  const { data: started, error: startError } = await db
    .from("ad_projects")
    .update({
      status: "active",
      settings: draft,
      // checked by generateAd(); the foreign keys also keep them inside the workspace
      product_id: draft.productId,
      brand_kit_id: draft.brandKitId,
    })
    .eq("id", order.projectId)
    .eq("workspace_id", order.workspaceId)
    .eq("status", "draft")
    .select("id");
  if (startError) throw new OrchestratorError(startError.message, "SAVE_FAILED");
  if (started.length === 0) {
    throw new OrchestratorError("This ad was already sent for generation.", "ALREADY_STARTED");
  }

  const mainId = randomUUID();
  const rest = `${script.body.trim()}\n\n${script.cta.trim()}`;
  const variants = hooks.map((hook, index) => ({
    id: index === 0 ? mainId : randomUUID(),
    workspace_id: order.workspaceId,
    project_id: order.projectId,
    parent_variant_id: index === 0 ? null : mainId,
    kind: index === 0 ? ("original" as const) : ("hook" as const),
    hook_text: hook.text.trim(),
    // what is said after the hook: the shared body and the call to action
    script: rest,
    language: languageById(draft.language).adLanguage,
    presenter_id: draft.presenterId,
    voice_id: draft.voiceId,
    tier: draft.tier,
    formats: draft.formats,
    status: "queued" as const,
    watermarked: order.watermarked,
    created_by: order.userId,
  }));
  // one insert = all or nothing
  const { error: insertError } = await db.from("ad_variants").insert(variants);
  if (insertError) {
    // give the draft back, so the user can try again
    await db.from("ad_projects").update({ status: "draft" }).eq("id", order.projectId);
    throw new OrchestratorError(insertError.message, "SAVE_FAILED");
  }
  return { variantIds: variants.map((variant) => variant.id) };
}
