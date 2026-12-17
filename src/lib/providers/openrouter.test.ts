import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

const { generateJson } = await import("./openrouter.ts");

let sent: Record<string, unknown> = {};
function fakeOpenRouter(answer: object, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: RequestInit) => {
      sent = JSON.parse(String(init.body));
      return Response.json(answer, { status });
    }),
  );
}
const reply = (content: string, extra: object = {}) => ({
  model: "google/gemini-2.5-flash-lite",
  choices: [{ finish_reason: "stop", message: { content } }],
  usage: { prompt_tokens: 40, completion_tokens: 25, cost: 0.000014 },
  ...extra,
});

const request = {
  model: "google/gemini-2.5-flash-lite",
  system: "No medical claims.",
  prompt: "3 hooks for a serum",
  schema: z.object({ hooks: z.array(z.string()) }),
  schemaName: "ad_hooks",
};

beforeEach(() => vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("generateJson", () => {
  it("asks for strict JSON in our shape and returns it with the cost", async () => {
    fakeOpenRouter(reply('{"hooks":["a","b","c"]}'));
    const result = await generateJson(request);
    expect(result).toEqual({
      data: { hooks: ["a", "b", "c"] },
      model: "google/gemini-2.5-flash-lite",
      usage: { promptTokens: 40, completionTokens: 25, costUsd: 0.000014 },
    });
    expect(sent.response_format).toEqual({
      type: "json_schema",
      json_schema: {
        name: "ad_hooks",
        strict: true,
        schema: {
          type: "object",
          properties: { hooks: { type: "array", items: { type: "string" } } },
          required: ["hooks"],
          additionalProperties: false,
        },
      },
    });
    expect(sent.provider).toEqual({ require_parameters: true });
    expect(sent.messages).toEqual([
      { role: "system", content: "No medical claims." },
      { role: "user", content: "3 hooks for a serum" },
    ]);
  });

  it("accepts JSON wrapped in ``` fences", async () => {
    fakeOpenRouter(reply('```json\n{"hooks":["a"]}\n```'));
    expect((await generateJson(request)).data).toEqual({ hooks: ["a"] });
  });

  it("rejects an answer with the wrong shape", async () => {
    fakeOpenRouter(reply('{"hook":"a"}'));
    await expect(generateJson(request)).rejects.toThrow(/wrong shape/);
  });

  it("rejects a cut-off answer", async () => {
    fakeOpenRouter(
      reply('{"hooks":["a"', {
        choices: [{ finish_reason: "length", message: { content: '{"hooks":["a"' } }],
      }),
    );
    await expect(generateJson(request)).rejects.toThrow(/cut off/);
  });

  it("reports OpenRouter errors, e.g. out of credits", async () => {
    fakeOpenRouter({ error: { code: 402, message: "Insufficient credits" } }, 402);
    await expect(generateJson(request)).rejects.toMatchObject({
      provider: "openrouter",
      status: 402,
      retryable: false,
    });
  });
});
