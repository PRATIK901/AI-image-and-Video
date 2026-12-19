import "server-only";

import { moreVariations } from "@config/ad-style";
import type { HookStyleId } from "@config/hooks";
import { scriptLimits } from "@config/scripts";
import { readAdDraft } from "@/lib/ad-draft";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { hookKey } from "@/lib/variations";
import { CreditError, getBalance, getCreditPrices } from "@/server/credits";
import { checkText } from "@/server/moderation";
import { addHookVariations, OrchestratorError } from "@/server/orchestrator";
import { buildScriptRequest } from "@/server/script-request";
import { regenerateHook, type ScriptCheck } from "@/server/scripts";

// "Make more variations" on a finished ad (/app/ads/<id>): new hooks on the same body.
//   writeVariationHook()  a new hook in one style that fits the ad's body (the wizard's writer).
//   orderHookVariations() checks the chosen hooks again (text rules, limits, credits) and hands
//                         them to addHookVariations() (src/server/orchestrator.ts), which makes
//                         only each new hook's voice + presenter clip at the extra-hook price.

export type VariationErrorCode =
  | "NOT_FOUND"
  | "NOT_READY"
  | "EMPTY"
  | "TOO_MANY"
  | "TOO_LONG"
  | "DUPLICATE"
  | "BLOCKED"
  | "LIMIT"
  | "NO_CREDITS";

export class VariationError extends Error {
  constructor(
    readonly code: VariationErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "VariationError";
  }
}

const db = () => createSupabaseAdminClient();

/** The ad project (any status but draft) and its ads' hook text, if it is in the workspace. */
async function loadAd(workspaceId: string, projectId: string) {
  const [{ data: project }, { data: variants }] = await Promise.all([
    db()
      .from("ad_projects")
      .select("id, status, settings, product_id, brand_kit_id")
      .eq("id", projectId)
      .eq("workspace_id", workspaceId)
      .maybeSingle(),
    db()
      .from("ad_variants")
      .select("hook_text")
      .eq("project_id", projectId)
      .eq("workspace_id", workspaceId)
      // translations don't count as hook versions (they have their own limit)
      .neq("kind", "translation"),
  ]);
  if (!project || project.status === "draft") {
    throw new VariationError("NOT_FOUND", "This ad doesn't exist.");
  }
  return {
    project,
    draft: readAdDraft(project.settings),
    used: (variants ?? []).map((variant) => variant.hook_text),
  };
}

/** One new hook in `style` for the ad's body, different from `current` and the ad's hooks. */
export async function writeVariationHook(
  workspaceId: string,
  projectId: string,
  style: HookStyleId,
  current: string[],
): Promise<{ text: string; moderation: ScriptCheck }> {
  const { project, draft, used } = await loadAd(workspaceId, projectId);
  const script = draft.script;
  const productId = project.product_id ?? draft.productId;
  if (!script || !productId) throw new VariationError("NOT_FOUND", "This ad has no script.");
  const request = await buildScriptRequest(workspaceId, {
    productId,
    brandKitId: project.brand_kit_id,
    language: draft.language,
    ...draft.scriptSettings,
  });
  if (!request) {
    throw new VariationError("NOT_FOUND", "This ad's product doesn't exist any more.");
  }
  const hooks = [...script.hooks.map((hook) => hook.text), ...used, ...current].filter(
    (text): text is string => Boolean(text?.trim()),
  );
  const hook = await regenerateHook(request, {
    style,
    hooks,
    body: script.body,
    cta: script.cta,
  });
  return { text: hook.text, moderation: hook.moderation };
}

/** Checks the chosen hooks and starts their ads. Returns the new ads' ids. */
export async function orderHookVariations(
  context: { workspaceId: string; userId: string },
  projectId: string,
  texts: string[],
) {
  const hooks = texts.map((text) => text.trim().replace(/\s+/g, " ")).filter(Boolean);
  if (hooks.length === 0) throw new VariationError("EMPTY", "Pick at least one hook.");
  if (hooks.length > moreVariations.maxPerOrder) {
    throw new VariationError(
      "TOO_MANY",
      `Pick at most ${moreVariations.maxPerOrder} hooks at a time.`,
    );
  }
  if (hooks.some((hook) => hook.length > scriptLimits.hookChars)) {
    throw new VariationError(
      "TOO_LONG",
      `A hook can have at most ${scriptLimits.hookChars} characters.`,
    );
  }

  const { draft, used } = await loadAd(context.workspaceId, projectId);
  const keys = new Set(used.flatMap((text) => (text ? [hookKey(text)] : [])));
  for (const hook of hooks) {
    if (keys.has(hookKey(hook))) {
      throw new VariationError("DUPLICATE", `“${hook}” is already one of this ad's hooks.`);
    }
    keys.add(hookKey(hook));
  }
  if (used.length + hooks.length > moreVariations.maxAds) {
    const left = Math.max(0, moreVariations.maxAds - used.length);
    throw new VariationError(
      "LIMIT",
      left === 0
        ? `This ad already has ${moreVariations.maxAds} versions, the most it can have.`
        : `This ad can get ${left} more version${left === 1 ? "" : "s"}.`,
    );
  }

  // Rule 6: hooks may come from anywhere (edited script, new writer run): check them again.
  const check = await checkText(
    hooks.join("\n\n"),
    {
      surface: "hooks",
      workspaceId: context.workspaceId,
      userId: context.userId,
      target: { table: "ad_projects", id: projectId },
    },
    "This hook",
  );
  if (!check.allowed) throw new VariationError("BLOCKED", check.message);

  const [prices, balance] = await Promise.all([getCreditPrices(), getBalance(context.workspaceId)]);
  const needed = prices.hook[draft.tier] * hooks.length;
  if (balance < needed) {
    throw new VariationError(
      "NO_CREDITS",
      `These variations need ${needed} credits and you have ${balance}.`,
    );
  }

  try {
    return await addHookVariations({
      workspaceId: context.workspaceId,
      userId: context.userId,
      projectId,
      hooks,
      maxAds: moreVariations.maxAds,
    });
  } catch (error) {
    if (error instanceof CreditError && error.code === "INSUFFICIENT_CREDITS") {
      throw new VariationError("NO_CREDITS", "You don't have enough credits for these variations.");
    }
    if (error instanceof OrchestratorError) {
      if (error.code === "NOT_READY") throw new VariationError("NOT_READY", error.message);
      if (error.code === "LIMIT") throw new VariationError("LIMIT", error.message);
      if (error.code === "NOT_FOUND") throw new VariationError("NOT_FOUND", error.message);
    }
    throw error;
  }
}
