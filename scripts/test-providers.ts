// Makes ONE cheap, real call to each AI provider and prints the result and what it cost.
//
//   npm run providers:test               all three (total well under $0.01)
//   npm run providers:test -- fal        only fal   (also: prodia, openrouter)
//
// Needs FAL_KEY, PRODIA_API_KEY and OPENROUTER_API_KEY in .env.local (a missing key only
// skips that provider). Spends real money from your provider balances, a fraction of a cent.
// The model ids below are test-only: real features read them from the models table.

import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import { falProvider } from "../src/lib/providers/fal.ts";
import { generateJson } from "../src/lib/providers/openrouter.ts";
import { prodiaProvider, runProdiaJob } from "../src/lib/providers/prodia.ts";
import { ProviderError, type AIProvider, type JobResult } from "../src/lib/providers/types.ts";

const PROMPT = "A glass bottle of face serum on a marble table, soft morning light, product photo";

/** Polls a queued job until it ends (the real app is told by a webhook instead). */
async function waitForJob(provider: AIProvider, endpoint: string, requestId: string) {
  const started = Date.now();
  let last = "";
  while (Date.now() - started < 120_000) {
    const status = await provider.getStatus(endpoint, requestId);
    if (status.state !== last) {
      last = status.state;
      const place =
        status.queuePosition === null ? "" : ` (queue position ${status.queuePosition})`;
      console.log(`  … ${status.state}${place}`);
    }
    if (status.state === "succeeded") return provider.getResult(endpoint, requestId);
    if (status.state === "failed") throw new Error(`job failed: ${status.error}`);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("still not done after 2 minutes");
}

async function testFal() {
  // FLUX.1 [schnell]: $0.003 per megapixel, rounded UP to whole megapixels (fal model page,
  // checked 2026-12-17). 512×512 = 0.26 MP → billed as 1 MP = $0.003.
  const endpoint = "fal-ai/flux/schnell";
  const { requestId } = await falProvider.submit(endpoint, {
    prompt: PROMPT,
    image_size: "square",
    num_images: 1,
    num_inference_steps: 4,
  });
  console.log(`  submitted, request id ${requestId}`);
  const result = await waitForJob(falProvider, endpoint, requestId);
  for (const file of result.files) if (file.kind === "url") console.log(`  image: ${file.url}`);
  return { costUsd: 0.003, costNote: "fal's listed price (fal doesn't report it per job)" };
}

async function testProdia() {
  // FLUX schnell (fast) on Prodia: Prodia reports the exact price itself (?price=true).
  const type = "inference.flux-fast.schnell.txt2img.v2";
  const config = { prompt: PROMPT, width: 512, height: 512, steps: 4 };
  let result: JobResult;
  try {
    const { requestId } = await prodiaProvider.submit(type, config);
    console.log(`  submitted (async API), job id ${requestId}`);
    result = await waitForJob(prodiaProvider, type, requestId);
  } catch (error) {
    // Not every job type allows the async API (HTTP 400): fall back to the direct call.
    if (!(error instanceof ProviderError && error.status === 400)) throw error;
    console.log(`  async API refused this job type (${error.message.slice(0, 120)})`);
    console.log("  trying the direct (synchronous) call instead");
    result = await runProdiaJob(type, config);
  }
  for (const file of result.files) {
    if (file.kind !== "bytes") continue;
    const extension = file.contentType?.split("/")[1]?.split(";")[0] ?? "bin";
    const path = join(tmpdir(), `provider-test-prodia.${extension}`);
    await writeFile(path, file.bytes);
    console.log(`  image (${Math.round(file.bytes.length / 1024)} KB) saved to ${path}`);
  }
  return {
    costUsd: result.costUsd,
    costNote: result.costUsd === null ? "Prodia sent no price" : "exact, reported by Prodia",
  };
}

async function testOpenRouter() {
  const { data, model, usage } = await generateJson({
    // Same model as the "text" row in scripts/seed-models.ts
    model: "google/gemini-2.5-flash-lite",
    system:
      "You write short hooks for vertical video ads of Indian D2C brands. No personal " +
      "testimonials, no medical claims, no income claims.",
    prompt: "Write 3 different hooks (max 12 words each) for a lightweight vitamin C face serum.",
    schema: z.object({ hooks: z.array(z.string()) }),
    schemaName: "ad_hooks",
    maxTokens: 300,
  });
  console.log(`  model: ${model}`);
  for (const hook of data.hooks) console.log(`  • ${hook}`);
  console.log(`  tokens: ${usage.promptTokens} in, ${usage.completionTokens} out`);
  return {
    costUsd: usage.costUsd,
    costNote: usage.costUsd === null ? "OpenRouter sent no cost" : "exact, reported by OpenRouter",
  };
}

const tests = { fal: testFal, prodia: testProdia, openrouter: testOpenRouter };
type TestName = keyof typeof tests;
const isTestName = (name: string): name is TestName => name in tests;

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => !isTestName(name));
if (unknown.length > 0) {
  console.error(`Unknown provider: ${unknown.join(", ")}. Use fal, prodia or openrouter.`);
  process.exit(1);
}
const selected = asked.length > 0 ? asked.filter(isTestName) : (Object.keys(tests) as TestName[]);

const summary: string[] = [];
let total = 0;
let failures = 0;
for (const name of selected) {
  console.log(`\n▶ ${name}`);
  const started = Date.now();
  try {
    const { costUsd, costNote } = await tests[name]();
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    total += costUsd ?? 0;
    const cost = costUsd === null ? "unknown" : `≈ $${costUsd.toFixed(5)}`;
    summary.push(`  ✔ ${name.padEnd(11)} ${seconds.padStart(5)} s   ${cost}  (${costNote})`);
  } catch (error) {
    failures += 1;
    // First line only: env errors explain which key to add.
    const message = (error instanceof Error ? error.message : String(error)).split("\n")[0];
    console.log(`  ✖ ${message}`);
    summary.push(`  ✖ ${name.padEnd(11)} failed: ${message}`);
  }
}

console.log(`\nSummary\n${summary.join("\n")}`);
console.log(`  Total spent: ≈ $${total.toFixed(5)} (≈ ₹${(total * 88).toFixed(2)} at ₹88/$)`);
if (failures > 0) process.exitCode = 1;
