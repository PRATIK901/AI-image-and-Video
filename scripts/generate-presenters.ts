// Makes the AI presenter library: a 9:16 portrait for each invented person in
// scripts/presenter-roster.ts (Seedream 4.5 on fal), and optionally a ~4 s idle preview clip
// (LTX Video on fal), saves the files to R2 and the presenters to the database.
//
//   npm run presenters:generate -- --dry-run          show the plan, prompts and cost (free)
//   npm run presenters:generate                       portraits for presenters that have none
//   npm run presenters:generate -- --videos           + idle clips for those without one
//   npm run presenters:generate -- --only=meera,arjun --force   make these two again
//   npm run presenters:generate -- --publish          show the generated presenters to users
//   npm run presenters:generate -- --only=meera --unpublish     hide one again
//
// It costs real money: the estimate is printed first and you must type "yes" (or pass --yes).
// New presenters are saved HIDDEN: look at every face first (no one who looks like a famous
// person, no odd hands or eyes), then --publish. Needs FAL_KEY, the R2 keys and the Supabase
// keys in .env.local. Safe to run again: presenters that already have files are skipped.

import { createInterface } from "node:readline/promises";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "../src/lib/env.ts";
import {
  extensionFor,
  idleVideoCostUsd,
  idleVideoInput,
  idleVideoModel,
  pickPresenters,
  planGeneration,
  presenterImageInput,
  presenterImageModel,
  presenterRow,
  type ExistingPresenter,
  type PresenterSpec,
} from "../src/lib/presenter-generation.ts";
import { falProvider } from "../src/lib/providers/fal.ts";
import { deleteObject, getPublicUrl, uploadFromUrl } from "../src/lib/r2.ts";
import type { Database } from "../src/lib/supabase/types.ts";
import { presenterRoster } from "./presenter-roster.ts";

const CONCURRENCY = 4;

// ---------- command-line options ----------

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const onlyArg = args.find((arg) => arg.startsWith("--only="));
const options = {
  dryRun: flag("dry-run"),
  videos: flag("videos"),
  force: flag("force"),
  yes: flag("yes"),
  publish: flag("publish"),
  unpublish: flag("unpublish"),
  only: onlyArg
    ? onlyArg
        .slice("--only=".length)
        .split(",")
        .map((slug) => slug.trim())
        .filter(Boolean)
    : null,
};
const known = ["dry-run", "videos", "force", "yes", "publish", "unpublish"];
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

async function existingPresenters(db: Db, slugs: string[]) {
  const { data, error } = await db
    .from("presenters")
    .select("slug, source_image_key, preview_video_key")
    .in("slug", slugs);
  if (error) throw new Error(`Couldn't read presenters: ${error.message}`);
  return data satisfies ExistingPresenter[];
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

/** Submits a fal job and waits for it (scripts poll; the app uses webhooks). */
async function runFal(endpoint: string, input: Record<string, unknown>, limitMs: number) {
  const { requestId } = await falProvider.submit(endpoint, input);
  const started = Date.now();
  while (Date.now() - started < limitMs) {
    const status = await falProvider.getStatus(endpoint, requestId);
    if (status.state === "succeeded") {
      const result = await falProvider.getResult(endpoint, requestId);
      const file = result.files.find((item) => item.kind === "url");
      if (!file || file.kind !== "url") throw new Error("fal returned no file");
      return file;
    }
    if (status.state === "failed") throw new Error(`fal job failed: ${status.error}`);
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`fal job ${requestId} not done after ${limitMs / 60_000} minutes`);
}

// ---------- the steps ----------

async function makePortrait(db: Db, spec: PresenterSpec, existing: ExistingPresenter | undefined) {
  const file = await runFal(presenterImageModel.endpoint, presenterImageInput(spec), 5 * 60_000);
  const key = `presenters/${spec.slug}/portrait-${randomUUID()}.${extensionFor(file.contentType, "png")}`;
  await uploadFromUrl(file.url, key, { aiGenerated: true, maxBytes: 30 * 1024 * 1024 });

  const row = {
    ...presenterRow(spec, presenterRoster.indexOf(spec) * 10),
    source_image_key: key,
    preview_image_key: key,
  };
  if (existing) {
    // a new face makes the old idle clip wrong: it goes too
    const { error } = await db
      .from("presenters")
      .update({ ...row, preview_video_key: null })
      .eq("slug", spec.slug);
    if (error) throw new Error(error.message);
    await deleteObject(existing.source_image_key);
    if (existing.preview_video_key) await deleteObject(existing.preview_video_key);
  } else {
    // hidden until you have looked at it (then --publish)
    const { error } = await db.from("presenters").insert({ ...row, enabled: false });
    if (error) throw new Error(error.message);
  }
  console.log(`  ✔ ${spec.slug}: portrait saved (${key})`);
}

async function makeIdleVideo(db: Db, spec: PresenterSpec) {
  const { data, error } = await db
    .from("presenters")
    .select("source_image_key, preview_video_key")
    .eq("slug", spec.slug)
    .single();
  if (error) throw new Error(`no portrait yet (${error.message})`);
  const file = await runFal(
    idleVideoModel.endpoint,
    idleVideoInput(getPublicUrl(data.source_image_key)),
    10 * 60_000,
  );
  const key = `presenters/${spec.slug}/idle-${randomUUID()}.${extensionFor(file.contentType, "mp4")}`;
  await uploadFromUrl(file.url, key, {
    aiGenerated: true,
    contentType: "video/mp4",
    maxBytes: 50 * 1024 * 1024,
  });
  const update = await db
    .from("presenters")
    .update({ preview_video_key: key })
    .eq("slug", spec.slug);
  if (update.error) throw new Error(update.error.message);
  if (data.preview_video_key) await deleteObject(data.preview_video_key);
  console.log(`  ✔ ${spec.slug}: idle clip saved (${key})`);
}

async function setVisible(db: Db, slugs: string[], enabled: boolean) {
  const { data, error } = await db
    .from("presenters")
    .update({ enabled })
    .in("slug", slugs)
    .select("slug");
  if (error) throw new Error(error.message);
  console.log(
    `${enabled ? "Published" : "Hidden"}: ${data.length} presenter(s)${data.length ? ` (${data.map((row) => row.slug).join(", ")})` : ""}.`,
  );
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
  const selected = pickPresenters(presenterRoster, options.only);
  const slugs = selected.map((spec) => spec.slug);

  if (options.publish || options.unpublish) {
    await setVisible(database(), slugs, options.publish);
    return;
  }

  // The database is optional for a dry run (it only tells what already exists).
  let db: Db | null = null;
  let existing: ExistingPresenter[] = [];
  try {
    db = database();
    existing = await existingPresenters(db, slugs);
  } catch (error) {
    if (!options.dryRun) throw error;
    console.log(
      `(Couldn't read the database, planning as if it were empty: ${(error as Error).message.split("\n")[0]})`,
    );
  }

  const plan = planGeneration(selected, existing, options);
  console.log(
    `Presenters selected: ${selected.length} (${existing.length} already have a portrait)`,
  );
  console.log(
    `  Portraits:  ${plan.images.length} × ${usd(presenterImageModel.costUsd)}  (${presenterImageModel.endpoint})`,
  );
  console.log(
    `  Idle clips: ${plan.videos.length} × ${usd(idleVideoCostUsd)}  (${idleVideoModel.endpoint}, ${idleVideoModel.frames} frames ≈ ${(idleVideoModel.frames / idleVideoModel.fps).toFixed(1)} s, 480p)` +
      (options.videos ? "" : "  — add --videos to make them"),
  );
  console.log(`  Estimated total: ${usd(plan.costUsd)} (fal's listed prices, checked 2026-12-18)`);

  if (options.dryRun) {
    for (const spec of plan.images) {
      console.log(`\n[${spec.slug}] ${presenterImageInput(spec).prompt}`);
    }
    console.log("\nDry run: nothing was generated or saved.");
    return;
  }
  if (plan.images.length + plan.videos.length === 0) {
    console.log(
      "Nothing to do: every selected presenter already has its files (use --force to remake).",
    );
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

  const bySlug = new Map(existing.map((row) => [row.slug, row]));
  console.log(`\nMaking ${plan.images.length} portrait(s)…`);
  const failedImages = await inPool(plan.images, (spec) =>
    makePortrait(db!, spec, bySlug.get(spec.slug)),
  );

  const failedSlugs = new Set(failedImages.map(({ item }) => item.slug));
  const videos = plan.videos.filter((spec) => !failedSlugs.has(spec.slug));
  if (videos.length) console.log(`\nMaking ${videos.length} idle clip(s)…`);
  const failedVideos = await inPool(videos, (spec) => makeIdleVideo(db!, spec));

  const made =
    (plan.images.length - failedImages.length) * presenterImageModel.costUsd +
    (videos.length - failedVideos.length) * idleVideoCostUsd;
  console.log(`\nDone. Spent about ${usd(made)}.`);
  for (const { item, error } of [...failedImages, ...failedVideos]) {
    console.error(`  ✘ ${item.slug}: ${error instanceof Error ? error.message : String(error)}`);
  }
  if (failedImages.length + failedVideos.length) {
    console.error(
      "Run the same command again to retry the ones that failed (finished ones are skipped).",
    );
    process.exitCode = 1;
  }
  console.log(
    "\nNext: look at every new face (Supabase → presenters, or the R2 bucket → presenters/).\n" +
      "Remake a bad one with --only=<slug> --force, then show them to users with --publish.",
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
