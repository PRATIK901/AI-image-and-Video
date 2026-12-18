// Fills the voice library: for each voice in scripts/voice-catalog.ts, says a short sample line
// in its language (MiniMax Speech 2.8 Turbo on fal, through synthesize() in src/server/tts.ts),
// saves the MP3 to R2 (voices/samples/…) and the voice to the voices table.
//
//   npm run voices:seed -- --dry-run          show the plan and cost (free)
//   npm run voices:seed                       samples for voices that have none
//   npm run voices:seed -- --only=hindi_male_1_v2 --force   say these again
//   npm run voices:seed -- --publish          show the voices to users
//   npm run voices:seed -- --only=English_Jovialman --unpublish   hide one
//
// It costs real money (a few cents): the estimate is printed first and you must type "yes"
// (or pass --yes). New voices are saved HIDDEN: listen to every sample first, then --publish.
// Needs FAL_KEY, the R2 keys and the Supabase keys in .env.local, and the models table filled
// (npm run db:seed-models). Safe to run again.

import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "../src/lib/env.ts";
import { deleteObject, getPublicUrl } from "../src/lib/r2.ts";
import type { Database } from "../src/lib/supabase/types.ts";
import { storageKeys } from "../src/lib/uploads.ts";
import { planVoices, sampleLines, voiceKey, type VoiceSpec } from "../src/lib/voice-seeding.ts";
import { synthesize } from "../src/server/tts.ts";
import { voiceCatalog } from "./voice-catalog.ts";

const MODEL_SLUG = "minimax-speech-2.8-turbo";
const PROVIDER = "minimax";
const CONCURRENCY = 4;

// ---------- command-line options ----------

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const onlyArg = args.find((arg) => arg.startsWith("--only="));
const options = {
  dryRun: flag("dry-run"),
  force: flag("force"),
  yes: flag("yes"),
  publish: flag("publish"),
  unpublish: flag("unpublish"),
  only: onlyArg
    ? onlyArg
        .slice("--only=".length)
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
    : null,
};
const known = ["dry-run", "force", "yes", "publish", "unpublish"];
const unknown = args.filter(
  (arg) => !arg.startsWith("--only=") && !known.includes(arg.replace(/^--/, "")),
);
if (unknown.length) {
  console.error(`Unknown option(s): ${unknown.join(" ")}. See the top of this file.`);
  process.exit(1);
}

const usd = (value: number) => `$${value.toFixed(2)}`;

function database() {
  return createClient<Database>(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL,
    serverEnv.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
type Db = ReturnType<typeof database>;

function selectedVoices() {
  if (!options.only) return voiceCatalog;
  const missing = options.only.filter((id) => !voiceCatalog.some((spec) => spec.voiceId === id));
  if (missing.length) throw new Error(`Not in the voice catalog: ${missing.join(", ")}`);
  return voiceCatalog.filter((spec) => options.only!.includes(spec.voiceId));
}

async function voiceModel(db: Db) {
  const { data, error } = await db
    .from("models")
    .select("id, endpoint_id, cost_usd_per_unit, unit_size, enabled")
    .eq("slug", MODEL_SLUG)
    .maybeSingle();
  if (error) throw new Error(`Couldn't read the models table: ${error.message}`);
  if (!data) throw new Error(`Model "${MODEL_SLUG}" not found: run npm run db:seed-models first.`);
  return data;
}

/** Runs `work` on every item, `CONCURRENCY` at a time; returns the items that failed. */
async function inPool<T>(items: T[], work: (item: T) => Promise<void>) {
  const failed: { item: T; error: unknown }[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++];
      try {
        await work(item);
      } catch (error) {
        failed.push({ item, error });
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
  return failed;
}

async function makeSample(
  db: Db,
  model: Awaited<ReturnType<typeof voiceModel>>,
  spec: VoiceSpec,
  existing: { id: string; preview_audio_key: string | null } | undefined,
) {
  const text = sampleLines[spec.language];
  const speech = await synthesize(
    text,
    { endpoint: model.endpoint_id, voiceId: spec.voiceId, languageBoost: spec.languageBoost },
    { storageKey: storageKeys.voiceSample(`${spec.voiceId}-${spec.language}-${randomUUID()}.mp3`) },
  );
  const row = {
    name: spec.name,
    provider: PROVIDER,
    provider_voice_id: spec.voiceId,
    language: spec.language,
    gender: spec.gender,
    accent: spec.accent,
    style: spec.style,
    language_boost: spec.languageBoost,
    model_id: model.id,
    sample_text: text,
    preview_audio_key: speech.key,
    sort_order: voiceCatalog.indexOf(spec) * 10,
  };
  if (existing) {
    const { error } = await db.from("voices").update(row).eq("id", existing.id);
    if (error) throw new Error(error.message);
    if (existing.preview_audio_key) await deleteObject(existing.preview_audio_key);
  } else {
    // hidden until you have listened to it (then --publish)
    const { error } = await db.from("voices").insert({ ...row, enabled: false });
    if (error) throw new Error(error.message);
  }
  console.log(`  ✔ ${voiceKey(spec)}: ${(speech.durationMs / 1000).toFixed(1)} s sample saved`);
}

async function setVisible(db: Db, specs: VoiceSpec[], enabled: boolean) {
  const { data, error } = await db
    .from("voices")
    .update({ enabled })
    .eq("provider", PROVIDER)
    .in("provider_voice_id", [...new Set(specs.map((spec) => spec.voiceId))])
    .not("preview_audio_key", "is", null)
    .select("provider_voice_id, language");
  if (error) throw new Error(error.message);
  console.log(`${enabled ? "Published" : "Hidden"}: ${data.length} voice(s).`);
}

async function confirm(costUsd: number) {
  if (options.yes) return true;
  if (!process.stdin.isTTY) {
    console.error("Not asking in a non-interactive terminal: pass --yes to spend the money.");
    return false;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(
    `\nSpend about ${usd(costUsd)} on fal.ai? Type "yes" to continue: `,
  );
  rl.close();
  return answer.trim().toLowerCase() === "yes";
}

async function main() {
  const selected = selectedVoices();

  if (options.publish || options.unpublish) {
    await setVisible(database(), selected, options.publish);
    return;
  }

  const db = database();
  const model = await voiceModel(db);
  const { data: existing, error } = await db
    .from("voices")
    .select("id, provider_voice_id, language, preview_audio_key")
    .eq("provider", PROVIDER);
  if (error) throw new Error(`Couldn't read voices: ${error.message}`);

  const plan = planVoices(selected, existing, {
    force: options.force,
    costUsdPerUnit: model.cost_usd_per_unit,
    unitSize: model.unit_size,
  });
  console.log(`Voices selected: ${selected.length} (${existing.length} already in the database)`);
  console.log(
    `  Samples to make: ${plan.todo.length} (${plan.characters} characters, ${model.endpoint_id})`,
  );
  console.log(`  Estimated cost: ${usd(plan.costUsd)} (price from the models table)`);
  if (!model.enabled) console.log("  Note: this model is switched off in the models table.");

  if (options.dryRun) {
    for (const spec of plan.todo) {
      console.log(
        `  - ${voiceKey(spec)} · ${spec.name} · ${spec.gender} · ${spec.accent} · ${spec.style}`,
      );
    }
    console.log("\nDry run: nothing was generated or saved.");
    return;
  }
  if (plan.todo.length === 0) {
    console.log("Nothing to do: every selected voice has a sample (use --force to make it again).");
    return;
  }

  // Check the keys before asking, so a missing one doesn't fail half-way.
  void serverEnv.FAL_KEY;
  void serverEnv.R2_BUCKET;
  void getPublicUrl("check");

  if (!(await confirm(plan.costUsd))) {
    console.log("Cancelled: nothing was spent.");
    return;
  }

  const byKey = new Map(
    existing.map((row) => [
      voiceKey({ voiceId: row.provider_voice_id, language: row.language }),
      row,
    ]),
  );
  console.log(`\nMaking ${plan.todo.length} sample(s)…`);
  const failed = await inPool(plan.todo, (spec) =>
    makeSample(db, model, spec, byKey.get(voiceKey(spec))),
  );

  console.log(`\nDone. ${plan.todo.length - failed.length} sample(s) saved.`);
  for (const { item, error: problem } of failed) {
    console.error(
      `  ✘ ${voiceKey(item)}: ${problem instanceof Error ? problem.message : String(problem)}`,
    );
  }
  if (failed.length) {
    console.error(
      "Run the same command again to retry the ones that failed (finished ones are skipped).",
    );
    process.exitCode = 1;
  }
  console.log(
    "\nNext: listen to every sample (Supabase → voices → preview_audio_key under your R2 public address).\n" +
      "Remake a bad one with --only=<voice id> --force, then show them to users with --publish.",
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
