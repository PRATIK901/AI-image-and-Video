"use server";

import {
  hookRequestSchema,
  scriptRequestSchema,
  type HookRequestInput,
  type ScriptRequestInput,
} from "@/lib/validation/script";
import { getAppContext } from "@/server/dashboard";
import { buildScriptRequest, writerProblem } from "@/server/script-request";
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

/** The script writer's request for the checked settings, in the current workspace. */
async function buildRequest(settings: ReturnType<typeof scriptRequestSchema.parse>) {
  const { workspace } = await getAppContext();
  return buildScriptRequest(workspace.id, settings);
}

/** "Write scripts": 5 hooks + body + CTA for one of your products. */
export async function writeScripts(input: ScriptRequestInput): Promise<WriteScriptsResult> {
  const parsed = scriptRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const request = await buildRequest(parsed.data);
  if (!request) return { error: NO_PRODUCT };
  try {
    return { script: await generateScripts(request) };
  } catch (error) {
    return { error: writerProblem(error) };
  }
}

/** "New hook" on one hook card: a fresh hook in that card's style. */
export async function writeNewHook(input: HookRequestInput): Promise<NewHookResult> {
  const parsed = hookRequestSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const request = await buildRequest(parsed.data);
  if (!request) return { error: NO_PRODUCT };
  const { style, hooks, body, cta } = parsed.data;
  try {
    const hook = await regenerateHook(request, { style, hooks, body, cta });
    return { text: hook.text, moderation: hook.moderation };
  } catch (error) {
    return { error: writerProblem(error) };
  }
}
