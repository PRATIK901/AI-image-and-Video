import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import type { RenderTaskInput } from "@/lib/generation-inputs";
import { ffmpeg, type Tools } from "./ffmpeg";
import { createLogger, megabytes, seconds } from "./log";
import { renderAd } from "./render/render";
import { stat } from "node:fs/promises";

// npm run sample — renders a test ad in all 3 formats from made-up clips (colour bars, tones),
// without Supabase, R2 or API keys. Checks that FFmpeg, fonts and the edit work on this machine
// (or inside the Docker image). Output: worker/out/ (or SAMPLE_OUT_DIR).
//   npm run sample -- --hindi    Hindi captions (checks Devanagari text)

const tools: Tools = {
  ffmpeg: process.env.FFMPEG_PATH ?? "ffmpeg",
  ffprobe: process.env.FFPROBE_PATH ?? "ffprobe",
};
const log = createLogger("sample");
const hindi = process.argv.includes("--hindi");
const dir = path.resolve(process.env.SAMPLE_OUT_DIR ?? "out");

const text = hindi
  ? {
      hook: "क्या आपकी त्वचा रूखी है?",
      body: "यह सीरम हल्का है, जल्दी समा जाता है और पूरे दिन नमी देता है।",
      cta: "आज ही ऑर्डर करें!",
    }
  : {
      hook: "Is your skin always dry by noon?",
      body: "This serum is light, sinks in fast and keeps your skin soft all day. One drop is enough.",
      cta: "Tap the link and try it today!",
    };

// made-up assets: presenter = moving test pattern, voice = a tone, B-roll = other patterns
const make: [string, string[]][] = [
  [
    "hook-presenter.mp4",
    ["-f", "lavfi", "-i", "testsrc2=s=720x1280:r=25:d=3", "-pix_fmt", "yuv420p"],
  ],
  [
    "body-presenter.mp4",
    ["-f", "lavfi", "-i", "testsrc2=s=720x1280:r=25:d=9", "-pix_fmt", "yuv420p"],
  ],
  ["hook-voice.mp3", ["-f", "lavfi", "-i", "sine=f=330:d=2.8"]],
  ["body-voice.mp3", ["-f", "lavfi", "-i", "sine=f=262:d=8.5"]],
  [
    "broll-1.mp4",
    ["-f", "lavfi", "-i", "mandelbrot=s=1280x720:r=25", "-t", "5", "-pix_fmt", "yuv420p"],
  ],
  ["broll-2.mp4", ["-f", "lavfi", "-i", "smptehdbars=s=1280x720:r=25:d=5", "-pix_fmt", "yuv420p"]],
  ["music.mp3", ["-f", "lavfi", "-i", "aevalsrc=0.2*sin(2*PI*196*t)+0.2*sin(2*PI*247*t):d=6"]],
  ["logo.png", ["-f", "lavfi", "-i", "color=c=0xFACC15:s=400x160:d=1", "-frames:v", "1"]],
];

const input = (format: RenderTaskInput["format"]): RenderTaskInput => {
  const asset = (key: string) => ({ key, url: key, seconds: null });
  return {
    version: 1,
    projectId: "sample",
    variantId: "sample",
    format,
    formats: ["9:16", "4:5", "1:1"],
    segments: {
      hook: {
        voice: asset("hook-voice.mp3"),
        presenter: asset("hook-presenter.mp4"),
        text: text.hook,
      },
      body: {
        voice: asset("body-voice.mp3"),
        presenter: asset("body-presenter.mp4"),
        text: text.body,
        cta: text.cta,
      },
    },
    broll: [asset("broll-1.mp4"), asset("broll-2.mp4")],
    language: hindi ? "hindi" : "english",
    captions: { style: "bold-pop" },
    music: "upbeat",
    endCard: true,
    brandKit: {
      name: "Glow Labs",
      logoKey: null,
      logoDarkKey: "logo.png",
      colors: { primary: "#7C3AED", secondary: "#06B6D4", accent: "#FACC15" },
      font: "poppins",
      ctaText: "Shop now",
      endCardStyle: "gradient",
      website: "https://www.glowlabs.in/",
      instagram: "glowlabs",
    },
    watermark: true,
    watermarkText: "Made with AI · Free trial (sample)",
    aiLabel: true,
    targetSeconds: 15,
  };
};

async function main() {
  const started = Date.now();
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  for (const [file, args] of make) await ffmpeg(tools, [...args, file], dir);
  log.info("Made test clips", { folder: dir });

  for (const format of ["9:16", "4:5", "1:1"] as const) {
    const name = format.replace(":", "x");
    const result = await renderAd({
      input: input(format),
      files: {
        hookVoice: "hook-voice.mp3",
        hookPresenter: "hook-presenter.mp4",
        bodyVoice: "body-voice.mp3",
        bodyPresenter: "body-presenter.mp4",
        broll: ["broll-1.mp4", "broll-2.mp4"],
        cornerLogo: "logo.png",
        endCardLogo: "logo.png",
        music: "music.mp3",
      },
      dir,
      tools,
      log: log.child(format),
      out: { video: `sample-${name}.mp4`, poster: `sample-${name}.jpg` },
    });
    const size = (await stat(path.join(dir, result.video))).size;
    log.info(`Made ${result.video}`, { seconds: result.seconds.toFixed(1), size: megabytes(size) });
  }
  log.info(`Sample ads ready in ${dir}`, { took: seconds(started) });
}

main().catch((error) => {
  log.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
