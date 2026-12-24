"use server";

import {
  hookRequestSchema,
  scriptRequestSchema,
  type HookRequestInput,
  type ScriptRequestInput,
} from "@/lib/validation/script";
import { track } from "@/server/analytics";
import { getAppContext } from "@/server/dashboard";
import { slowDownFor } from "@/server/rate-limit";
import { buildScriptRequest, scriptSettingsProblem, writerProblem } from "@/server/script-request";
import {
  generateScripts,
  regenerateHook,
  type GeneratedScript,
  type ScriptCheck,
} from "@/server/scripts";

// Script actions of the create-ad wizard (step 2). The product and brand kit are loaded here
// (from the current workspace), never taken from the browser, so a script can only be written
// for your own product. Draft, price and Generate actions: draft-actions.ts.

export type WriteScriptsResult = { script: GeneratedScript } | { error: string };
export type NewHookResult = { text: string; moderation: ScriptCheck } | { error: string };

const NO_PRODUCT = "This product doesn't exist any more. Please pick another one.";

/**
 * The script writer's request for the checked settings, in the current workspace, or an error
 * (no such product, or the offer / festival text breaks our rules).
 */
async function buildRequest(
  settings: ReturnType<typeof scriptRequestSchema.parse>,
): Promise<
  { request: NonNullable<Awaited<ReturnType<typeof buildScriptRequest>>> } | { error: string }
> {
  const { user, workspace } = await getAppContext();
  const request = await buildScriptRequest(workspace.id, settings);
  if (!request) return { error: NO_PRODUCT };
  const problem = await scriptSettingsProblem(request, {
    workspaceId: workspace.id,
    userId: user.id,
    productId: settings.productId,
  });
  return problem ? { error: problem } : { request };
}

/** "Write scripts": 5 hooks + body + CTA for one of your products. */
export async function writeScripts(input: ScriptRequestInput): Promise<WriteScriptsResult> {
  const parsed = scriptRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const built = await buildRequest(parsed.data);
  if ("error" in built) return built;
  try {
    const script = await generateScripts(built.request);
    const { user } = await getAppContext();
    await track({
      event: "script_generated",
      userId: user.id,
      properties: {
        language: parsed.data.language,
        length_seconds: parsed.data.duration,
        hook_styles: parsed.data.hookStyles.length,
      },
    });
    return { script };
  } catch (error) {
    return { error: writerProblem(error) };
  }
}

/** "New hook" on one hook card: a fresh hook in that card's style. */
export async function writeNewHook(input: HookRequestInput): Promise<NewHookResult> {
  const parsed = hookRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const busy = await slowDownFor("script");
  if (busy) return { error: busy };
  const built = await buildRequest(parsed.data);
  if ("error" in built) return built;
  const { style, hooks, body, cta } = parsed.data;
  try {
    const hook = await regenerateHook(built.request, { style, hooks, body, cta });
    return { text: hook.text, moderation: hook.moderation };
  } catch (error) {
    return { error: writerProblem(error) };
  }
}
