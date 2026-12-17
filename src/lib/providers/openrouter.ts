import "server-only";

import { z } from "zod";
import { publicEnv, serverEnv } from "../env.ts";
import { providerFetch } from "./http.ts";
import { ProviderError } from "./types.ts";

// OpenRouter: a cheap text model for ad scripts and hooks (OpenAI-compatible chat API).
// Checked 2026-12-17 on openrouter.ai/docs:
// - POST https://openrouter.ai/api/v1/chat/completions, header "Authorization: Bearer <key>"
// - JSON output: response_format { type: "json_schema", json_schema: { name, strict, schema } },
//   with provider.require_parameters = true so only providers that support it are used
// - usage { prompt_tokens, completion_tokens, cost } comes back by default
//   (cost is in OpenRouter credits: 1 credit = 1 US dollar)
// The model id comes from the models table (type "text").
// Scripts must avoid fake personal testimonials, medical claims and income claims (CLAUDE.md
// rule 6): put those rules in `system`.

const CHAT_URL = "https://openrouter.ai/api/v1/chat/completions";

export type JsonRequest<T> = {
  /** OpenRouter model id, e.g. "google/gemini-2.5-flash-lite". */
  model: string;
  /** Instructions for the model (tone, rules, banned claims). */
  system: string;
  /** What to write, e.g. product details + hook style + language. */
  prompt: string;
  /** Shape of the answer. The model is told to follow it and the answer is checked. */
  schema: z.ZodType<T>;
  /** Short name for the schema (letters, digits, _ and -), e.g. "ad_hooks". */
  schemaName: string;
  maxTokens?: number;
  temperature?: number;
};

export type TextUsage = {
  promptTokens: number;
  completionTokens: number;
  /** What the call cost us in USD (null if OpenRouter didn't say). */
  costUsd: number | null;
};

type ChatResponse = {
  model?: string;
  choices?: { finish_reason?: string; message?: { content?: string | null } }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number; cost?: number };
  error?: { message?: string; code?: number };
};

/** Asks the model for JSON in the given shape, checks it, and returns it with the cost. */
export async function generateJson<T>(
  request: JsonRequest<T>,
): Promise<{ data: T; model: string; usage: TextUsage }> {
  const schema = z.toJSONSchema(request.schema);
  delete schema.$schema; // not needed by OpenRouter
  const response = await providerFetch("openrouter", CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serverEnv.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      // Optional: shows our app on openrouter.ai's stats
      "HTTP-Referer": publicEnv.NEXT_PUBLIC_APP_URL,
    },
    body: JSON.stringify({
      model: request.model,
      messages: [
        { role: "system", content: request.system },
        { role: "user", content: request.prompt },
      ],
      max_tokens: request.maxTokens ?? 1000,
      temperature: request.temperature ?? 0.8,
      response_format: {
        type: "json_schema",
        json_schema: { name: request.schemaName, strict: true, schema },
      },
      provider: { require_parameters: true },
    }),
  });

  const body = (await response.json()) as ChatResponse;
  if (body.error) {
    throw new ProviderError("openrouter", body.error.message ?? "unknown error", body.error.code);
  }
  const choice = body.choices?.[0];
  if (choice?.finish_reason === "length") {
    throw new ProviderError("openrouter", "the answer was cut off: raise maxTokens");
  }
  const text = choice?.message?.content;
  if (!text) throw new ProviderError("openrouter", "the answer was empty");

  let json: unknown;
  try {
    // Some models still wrap JSON in ```json fences: strip them.
    json = JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, ""));
  } catch {
    throw new ProviderError("openrouter", `the answer was not JSON: ${text.slice(0, 200)}`);
  }
  const checked = request.schema.safeParse(json);
  if (!checked.success) {
    throw new ProviderError(
      "openrouter",
      `the answer had the wrong shape: ${checked.error.issues[0]?.message}`,
    );
  }
  return {
    data: checked.data,
    model: body.model ?? request.model,
    usage: {
      promptTokens: body.usage?.prompt_tokens ?? 0,
      completionTokens: body.usage?.completion_tokens ?? 0,
      costUsd: body.usage?.cost ?? null,
    },
  };
}
