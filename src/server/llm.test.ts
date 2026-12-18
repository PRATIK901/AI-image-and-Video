import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// llm.ts with OpenRouter replaced by a fake fetch() that plays back prepared answers.

vi.mock("server-only", () => ({}));

const { enhancePrompt, moderateText, LLM_MAX_INPUT_CHARS } = await import("./llm");

type Sent = {
  model: string;
  temperature: number;
  messages: { role: string; content: string }[];
  response_format: { json_schema: { name: string } };
};
let sent: Sent[] = [];

/** fetch() answers each call with the next item: a model reply (object) or an HTTP error (number). */
function fakeOpenRouter(...answers: (object | number)[]) {
  sent = [];
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    sent.push(JSON.parse(String(init.body)) as Sent);
    const answer = answers[Math.min(sent.length - 1, answers.length - 1)];
    return typeof answer === "number"
      ? new Response("busy", { status: answer })
      : Response.json(answer);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const reply = (content: object | string) => ({
  model: "google/gemini-2.5-flash-lite",
  choices: [
    {
      finish_reason: "stop",
      message: { content: typeof content === "string" ? content : JSON.stringify(content) },
    },
  ],
  usage: { prompt_tokens: 100, completion_tokens: 50, cost: 0.00003 },
});

/** Runs a call while letting the retry waits pass instantly. */
async function run<T>(call: Promise<T>): Promise<T> {
  const settled = call.then(
    (value) => ({ ok: true as const, value }),
    (error: unknown) => ({ ok: false as const, error }),
  );
  await vi.runAllTimersAsync();
  const result = await settled;
  if (!result.ok) throw result.error;
  return result.value;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("enhancePrompt", () => {
  it("turns an idea into a detailed image prompt with the default model", async () => {
    fakeOpenRouter(reply({ prompt: "  A frosted glass serum bottle on wet marble…  " }));
    const prompt = await run(enhancePrompt(" serum bottle on marble ", "image"));

    expect(prompt).toBe("A frosted glass serum bottle on wet marble…");
    expect(sent).toHaveLength(1);
    expect(sent[0].model).toBe("google/gemini-2.5-flash-lite");
    expect(sent[0].response_format.json_schema.name).toBe("enhanced_prompt");
    expect(sent[0].messages[0].content).toMatch(/product photos/);
    // the user's text goes in as a JSON string, so it can't pose as instructions
    expect(sent[0].messages[1].content).toBe('Idea: "serum bottle on marble"');
  });

  it("uses B-roll instructions for kind 'broll'", async () => {
    fakeOpenRouter(reply({ prompt: "Slow push-in on the bottle…" }));
    await run(enhancePrompt("bottle with water splash", "broll"));
    expect(sent[0].messages[0].content).toMatch(/5-second vertical B-roll clip/);
  });

  it("uses the model from OPENROUTER_MODEL", async () => {
    vi.stubEnv("OPENROUTER_MODEL", "openai/gpt-4.1-nano");
    fakeOpenRouter(reply({ prompt: "x" }));
    await run(enhancePrompt("idea", "image"));
    expect(sent[0].model).toBe("openai/gpt-4.1-nano");
  });

  it("rejects empty and too-long text without calling the model", async () => {
    const fetchMock = fakeOpenRouter(reply({ prompt: "x" }));
    await expect(enhancePrompt("   ", "image")).rejects.toThrow(/empty/);
    await expect(enhancePrompt("a".repeat(LLM_MAX_INPUT_CHARS + 1), "image")).rejects.toThrow(
      /too long/,
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("retries", () => {
  it("tries again after an answer with the wrong shape", async () => {
    fakeOpenRouter(reply({ text: "oops" }), reply({ prompt: "fixed" }));
    expect(await run(enhancePrompt("idea", "image"))).toBe("fixed");
    expect(sent).toHaveLength(2);
  });

  it("tries again after an answer that is not JSON", async () => {
    fakeOpenRouter(reply("Sure! Here is your prompt"), reply({ prompt: "fixed" }));
    expect(await run(enhancePrompt("idea", "image"))).toBe("fixed");
    expect(sent).toHaveLength(2);
  });

  it("tries again after a rate limit or outage", async () => {
    fakeOpenRouter(429, 503, reply({ prompt: "fixed" }));
    expect(await run(enhancePrompt("idea", "image"))).toBe("fixed");
    expect(sent).toHaveLength(3);
  });

  it("gives up after 3 attempts", async () => {
    fakeOpenRouter(502);
    await expect(run(enhancePrompt("idea", "image"))).rejects.toMatchObject({
      name: "ProviderError",
      status: 502,
    });
    expect(sent).toHaveLength(3);
  });

  it("does not retry errors that won't fix themselves (bad key, no credits)", async () => {
    fakeOpenRouter(402);
    await expect(run(moderateText("hello"))).rejects.toMatchObject({ status: 402 });
    expect(sent).toHaveLength(1);
  });
});

describe("moderateText", () => {
  it("allows clean text", async () => {
    fakeOpenRouter(reply({ flags: [] }));
    const result = await run(moderateText("Lightweight vitamin C serum for a glowing look."));

    expect(result).toEqual({ allowed: true, reasons: [] });
    expect(sent[0].temperature).toBe(0);
    expect(sent[0].response_format.json_schema.name).toBe("moderation");
    expect(sent[0].messages[1].content).toBe(
      'Text to check: "Lightweight vitamin C serum for a glowing look."',
    );
  });

  it("blocks flagged text and returns every reason", async () => {
    const flags = [
      { category: "medical_claim", detail: '"cures acne in 7 days"' },
      { category: "fake_testimonial", detail: '"I used this for 30 days"' },
      { category: "real_person", detail: '"as used by a famous actor, Ranveer Singh"' },
    ];
    fakeOpenRouter(reply({ flags }));
    const result = await run(
      moderateText("I used this for 30 days, as used by Ranveer Singh. Cures acne in 7 days!"),
    );
    expect(result).toEqual({ allowed: false, reasons: flags });
  });

  it("retries when the model invents a category", async () => {
    fakeOpenRouter(
      reply({ flags: [{ category: "spam", detail: "x" }] }),
      reply({ flags: [{ category: "income_claim", detail: '"earn ₹50,000 a month"' }] }),
    );
    const result = await run(moderateText("Earn ₹50,000 a month from home!"));
    expect(result.reasons).toEqual([
      { category: "income_claim", detail: '"earn ₹50,000 a month"' },
    ]);
    expect(sent).toHaveLength(2);
  });

  it("allows empty text and rejects too-long text, without calling the model", async () => {
    const fetchMock = fakeOpenRouter(reply({ flags: [] }));
    expect(await moderateText("  ")).toEqual({ allowed: true, reasons: [] });
    await expect(moderateText("a".repeat(LLM_MAX_INPUT_CHARS + 1))).rejects.toThrow(/too long/);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
