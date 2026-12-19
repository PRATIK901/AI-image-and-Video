import { copyFile, cp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { CaptionCue, RenderTaskInput } from "@/lib/generation-inputs";
import { ffmpeg, probeSeconds, type Tools } from "../ffmpeg";
import { seconds, type Logger } from "../log";
import { endCardArgs, finalArgs, FONTS_DIR, joinArgs, posterArgs, segmentArgs } from "./filters";
import type { Measure } from "./fonts";
import { adOverlay, endCardOverlay } from "./overlays";
import { frameSizes, planTimeline } from "./timeline";

// Makes one ad in one format from files already in the task's folder:
//   (a translation: its lip-synced presenter pieces are joined into one clip first)
//   hook part + body part (B-roll cutaways) + end card → joined with logo, captions, labels,
//   emoji pictures and ducked music → MP4 + poster JPG.
// `assetsDir` holds the bundled fonts and emoji pictures (worker/assets).

/** The task's files, by name inside its folder. */
export type LocalFiles = {
  hookVoice: string;
  /** The presenter clip, or a translation's lip-synced pieces in order. */
  hookPresenter: string[];
  bodyVoice: string;
  bodyPresenter: string[];
  broll: string[];
  cornerLogo: string | null;
  endCardLogo: string | null;
  music: string | null;
};

/** The finished files, the video's length and the caption lines drawn (the app shows them). */
export type RenderResult = { video: string; poster: string; seconds: number; cues: CaptionCue[] };

export async function renderAd(options: {
  input: RenderTaskInput;
  files: LocalFiles;
  dir: string;
  tools: Tools;
  log: Logger;
  assetsDir: string;
  measure: Measure;
  signal?: AbortSignal;
  /** Output file names (inside `dir`). */
  out?: { video: string; poster: string };
}): Promise<RenderResult> {
  const { input, files, dir, tools, log, signal } = options;
  const size = frameSizes[input.format];
  const out = options.out ?? { video: "out.mp4", poster: "poster.jpg" };
  const run = async (step: string, args: string[]) => {
    const started = Date.now();
    await ffmpeg(tools, args, dir, signal);
    log.info(`${step} done`, { took: seconds(started) });
  };

  // 1. lengths: each part lasts as long as its voice-over
  const [hook, body, ...broll] = await Promise.all([
    probeSeconds(tools, files.hookVoice, dir),
    probeSeconds(tools, files.bodyVoice, dir),
    ...files.broll.map((file) => probeSeconds(tools, file, dir)),
  ]);
  const timeline = planTimeline({ hook, body, broll, endCard: input.endCard });
  log.info("Timeline", {
    format: input.format,
    hook: hook.toFixed(1),
    body: body.toFixed(1),
    cutaways: timeline.cutaways.length,
    endCard: Boolean(timeline.endCard),
    total: timeline.total.toFixed(1),
    music: Boolean(files.music),
  });

  // 2. text layers (+ the fonts and emoji pictures they use)
  const overlay = adOverlay(input, timeline, size, options.measure);
  await writeFile(`${dir}/ad.ass`, overlay.ass, "utf8");
  await cp(join(options.assetsDir, "fonts"), join(dir, FONTS_DIR), { recursive: true });
  for (const file of new Set(overlay.emojis.map((emoji) => emoji.file))) {
    await copyFile(join(options.assetsDir, "emoji", file), join(dir, file));
  }
  log.info("Captions", {
    style: input.captions.style,
    lines: overlay.cues.length,
    timing: input.captions.cues
      ? "edited"
      : input.segments.hook.words || input.segments.body.words
        ? "transcript"
        : "estimated",
    emojis: overlay.emojis.length,
  });

  // 3. the parts (a translation's presenter pieces joined first)
  const presenter = async (part: "hook" | "body", clips: string[]) => {
    if (clips.length === 1) return clips[0]!;
    const out = `${part}-presenter-joined.mp4`;
    await run(`Join ${part} pieces`, joinArgs({ parts: clips, size, out }));
    return out;
  };
  const hookPresenter = await presenter("hook", files.hookPresenter);
  const bodyPresenter = await presenter("body", files.bodyPresenter);
  await run(
    "Hook part",
    segmentArgs({
      presenter: hookPresenter,
      voice: files.hookVoice,
      duration: hook,
      size,
      out: "part-hook.mp4",
    }),
  );
  await run(
    "Body part",
    segmentArgs({
      presenter: bodyPresenter,
      voice: files.bodyVoice,
      duration: body,
      size,
      cutaways: timeline.cutaways.map((cutaway) => ({ file: files.broll[cutaway.clip], cutaway })),
      out: "part-body.mp4",
    }),
  );
  const parts = ["part-hook.mp4", "part-body.mp4"];
  if (timeline.endCard) {
    const card = endCardOverlay(input, size, {
      duration: timeline.endCard.duration,
      hasLogo: Boolean(files.endCardLogo),
    });
    await writeFile(`${dir}/end.ass`, card.ass, "utf8");
    await run(
      "End card",
      endCardArgs({
        size,
        duration: timeline.endCard.duration,
        background: card.background,
        logo: files.endCardLogo,
        ass: "end.ass",
        out: "part-end.mp4",
      }),
    );
    parts.push("part-end.mp4");
  }

  // 4. the finished ad + its poster
  await run(
    "Final video",
    finalArgs({
      parts,
      size,
      total: timeline.total,
      endCardStart: timeline.endCard?.start ?? null,
      music: files.music,
      logo: files.cornerLogo,
      ass: "ad.ass",
      emojis: overlay.emojis,
      // Rule 5: every AI output says so in its metadata
      metadata: {
        title: "AI-generated video ad",
        comment: "AI-generated: synthetic presenter and voice",
        description: "This video was made with AI (synthetic presenter and voice).",
        ai_generated: "true",
        synthetic_media: "true",
      },
      out: out.video,
    }),
  );
  await run("Poster", posterArgs(out.video, Math.min(1.5, hook * 0.6), out.poster));

  return {
    video: out.video,
    poster: out.poster,
    seconds: await probeSeconds(tools, out.video, dir),
    cues: overlay.cues,
  };
}
