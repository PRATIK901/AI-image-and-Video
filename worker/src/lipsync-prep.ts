import { writeFile } from "node:fs/promises";
import path from "node:path";
import type { LipsyncManifest, LipsyncPrepInput } from "@/lib/generation-inputs";
import { storageKeys } from "@/lib/uploads";
import { ffmpeg, probeSeconds, type Tools } from "./ffmpeg";
import { seconds, type Logger } from "./log";
import type { RenderTask } from "./queue";
import { pieceAudioArgs, pieceVideoArgs, planPieces } from "./render/lipsync";
import type { Storage } from "./storage";

// A translation's lip-sync prep task ('lipsync_prep'): for the hook and the body, download the
// original presenter clip and the new voice-over, cut both into the same 2–10 s pieces, upload
// them, and save their list (the manifest, JSON) as the task's output. The app then sends each
// piece to Kling LipSync (advanceAd). New folder names every attempt (files are cached as
// immutable): workspaces/<ws>/renders/<translation>/lipsync-<stamp>/hook-1.mp4, hook-1.m4a, …

export function readPrepInput(task: RenderTask): LipsyncPrepInput {
  const input = task.input as unknown as LipsyncPrepInput;
  if (!input || typeof input !== "object" || input.version !== 1 || !Array.isArray(input.parts)) {
    throw new Error("Unknown lip-sync prep task.");
  }
  for (const part of input.parts) {
    if (!part.video?.key || !part.audio?.key || !Number.isInteger(part.pieces) || part.pieces < 1) {
      throw new Error(`The ${part.part} part of the lip-sync prep task is incomplete.`);
    }
  }
  return input;
}

export async function prepareLipsync(options: {
  task: RenderTask;
  input: LipsyncPrepInput;
  dir: string;
  tools: Tools;
  storage: Storage;
  log: Logger;
  signal?: AbortSignal;
}) {
  const { task, input, dir, tools, storage, log, signal } = options;
  const folder = `lipsync-${Date.now().toString(36)}`;
  const key = (file: string) =>
    storageKeys.render(task.workspace_id, task.ad_variant_id, `${folder}/${file}`);
  const manifest: LipsyncManifest = { version: 1, parts: [] };
  let total = 0;

  for (const part of input.parts) {
    const started = Date.now();
    const clip = `${part.part}-clip${path.extname(part.video.key) || ".mp4"}`;
    const voice = `${part.part}-voice${path.extname(part.audio.key) || ".mp3"}`;
    for (const [from, to] of [
      [part.video.key, clip],
      [part.audio.key, voice],
    ] as const) {
      if ((await storage.download(from, path.join(dir, to), signal)) === null) {
        throw new Error(`Missing file in storage: ${from}`);
      }
    }
    const [voiceSeconds, clipSeconds] = await Promise.all([
      probeSeconds(tools, voice, dir),
      probeSeconds(tools, clip, dir),
    ]);
    const plan = planPieces(voiceSeconds, clipSeconds, part.pieces);
    total += plan.total;

    const pieces: LipsyncManifest["parts"][number]["pieces"] = [];
    for (const [index, piece] of plan.pieces.entries()) {
      const name = `${part.part}-${index + 1}`;
      await ffmpeg(
        tools,
        pieceVideoArgs({ source: clip, clipSeconds, plan, piece, out: `${name}.mp4` }),
        dir,
        signal,
      );
      await ffmpeg(tools, pieceAudioArgs({ voice, piece, out: `${name}.m4a` }), dir, signal);
      await storage.upload(key(`${name}.mp4`), path.join(dir, `${name}.mp4`), "video/mp4");
      await storage.upload(key(`${name}.m4a`), path.join(dir, `${name}.m4a`), "audio/mp4");
      pieces.push({ video: key(`${name}.mp4`), audio: key(`${name}.m4a`), seconds: piece.seconds });
    }
    manifest.parts.push({ part: part.part, pieces });
    log.info(`Cut the ${part.part}`, {
      voice: voiceSeconds.toFixed(1),
      clip: clipSeconds.toFixed(1),
      fit: plan.fit,
      pieces: plan.pieces.map((piece) => piece.seconds).join(" + "),
      took: seconds(started),
    });
  }

  await writeFile(path.join(dir, "pieces.json"), JSON.stringify(manifest), "utf8");
  const manifestKey = key("pieces.json");
  await storage.upload(manifestKey, path.join(dir, "pieces.json"), "application/json");
  return { manifestKey, seconds: total };
}
