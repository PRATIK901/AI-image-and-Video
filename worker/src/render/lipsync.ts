import { lipsyncLimits, splitLipsyncPieces } from "@/lib/lipsync";
import { FPS } from "./timeline";

// A translation's lip-sync prep (pure; tested in lipsync.test.ts): the original presenter clip
// and the new voice-over are cut into pieces of the same lengths, each 2–10 s, for Kling
// LipSync (limits in src/lib/lipsync.ts). File names are relative: FFmpeg runs in the task's
// folder.
//
//   planPieces()      where each piece starts and how long it is; how the clip is made long
//                     enough when the new voice-over is longer than the original clip
//   pieceVideoArgs()  one video piece: no sound, 720 px on its short side (Kling takes 720p+)
//   pieceAudioArgs()  the same piece of the voice-over (silence after its end, if needed)

/** A clip up to this much shorter than the new voice-over is slowed down; beyond, it loops. */
const MAX_STRETCH = 1.35;

export type PiecePlan = {
  /** Seconds the pieces add up to (the voice-over, or 2 s a piece if it is shorter). */
  total: number;
  pieces: { start: number; seconds: number }[];
  /** How the original clip covers `total`: as it is, slowed down a little, or looped. */
  fit: "trim" | "stretch" | "loop";
};

export function planPieces(voiceSeconds: number, clipSeconds: number, count: number): PiecePlan {
  const lengths = splitLipsyncPieces(voiceSeconds, count);
  if (!lengths) {
    throw new Error(
      `The new voice-over is ${voiceSeconds.toFixed(1)} s, longer than ${count} lip-sync pieces ` +
        `can carry (${count * lipsyncLimits.maxSeconds} s). Shorten the translation.`,
    );
  }
  const total = Math.round(lengths.reduce((sum, piece) => sum + piece, 0) * 1000) / 1000;
  let start = 0;
  const pieces = lengths.map((seconds) => {
    const piece = { start, seconds };
    start = Math.round((start + seconds) * 1000) / 1000;
    return piece;
  });
  const factor = total / clipSeconds;
  const fit = factor <= 1 ? "trim" : factor <= MAX_STRETCH ? "stretch" : "loop";
  return { total, pieces, fit };
}

const n = (value: number) => String(Math.round(value * 1000) / 1000);

/** 720 px on the short side, even sizes (720p: what Kling LipSync takes). */
const LIPSYNC_SCALE = "scale=w='if(lte(iw,ih),720,-2)':h='if(lte(iw,ih),-2,720)',setsar=1";

export function pieceVideoArgs(options: {
  source: string;
  clipSeconds: number;
  plan: PiecePlan;
  piece: { start: number; seconds: number };
  out: string;
}) {
  const { plan, piece } = options;
  const stretch =
    plan.fit === "stretch" ? `setpts=PTS*${n(plan.total / options.clipSeconds)},` : "";
  return [
    ...(plan.fit === "loop" ? ["-stream_loop", "-1"] : []),
    "-i",
    options.source,
    "-vf",
    // tpad: hold the last frame, so the piece is never a few frames short of its audio
    `${stretch}tpad=stop_mode=clone:stop_duration=1,trim=start=${n(piece.start)}:duration=${n(piece.seconds)},setpts=PTS-STARTPTS,fps=${FPS},${LIPSYNC_SCALE},format=yuv420p`,
    "-an",
    "-t",
    n(piece.seconds),
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "16",
    "-movflags",
    "+faststart",
    options.out,
  ];
}

export function pieceAudioArgs(options: {
  voice: string;
  piece: { start: number; seconds: number };
  out: string;
}) {
  const { piece } = options;
  return [
    "-i",
    options.voice,
    "-af",
    // silence after the voice-over's end, so a piece is never shorter than its video
    `apad,atrim=start=${n(piece.start)}:duration=${n(piece.seconds)},asetpts=PTS-STARTPTS`,
    "-t",
    n(piece.seconds),
    "-ac",
    "1",
    "-ar",
    "44100",
    "-c:a",
    "aac",
    "-b:a",
    "128k",
    options.out,
  ];
}
