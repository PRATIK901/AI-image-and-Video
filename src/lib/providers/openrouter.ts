import "server-only";

// OpenRouter: a cheap text model for ad scripts and hooks (OpenAI-compatible API).
// Env: OPENROUTER_API_KEY (serverEnv).
// Scripts must avoid fake personal testimonials, medical claims and income claims (CLAUDE.md rule 6).
//
// TODO (script prompt): POST https://openrouter.ai/api/v1/chat/completions with
//   "Authorization: Bearer <key>" and { model, messages }, return choices[0].message.content.
//   The model id comes from the database `models` table.

export type TextRequest = {
  /** OpenRouter model id, read from the models table. */
  model: string;
  /** Instructions for the model (tone, rules, banned claims). */
  system: string;
  /** What to write, e.g. product details + hook style + language. */
  prompt: string;
  maxTokens?: number;
};

/** Generates text (a script or hooks) and returns it. */
export const generateText: (request: TextRequest) => Promise<string> = async () => {
  throw new Error("Not set up yet: src/lib/providers/openrouter.ts generateText (see the TODO).");
};
