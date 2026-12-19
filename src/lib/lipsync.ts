// Lip-sync pieces of a translation (pure; tested in lipsync.test.ts). Also used by the render
// worker (/worker): keep it free of Next.js and server-only imports.
//
// Kling LipSync (fal-ai/kling-video/lipsync/audio-to-video), checked on fal's API page on
// 2026-12-19:
//   in   video_url  .mp4 / .mov, ≤ 100 MB, 2–10 s, 720p or 1080p, width and height 720–1920 px
//        audio_url  2–60 s, ≤ 5 MB (mp3, wav, m4a, aac, ogg)
//   out  video.url
//   price $0.014 per second of input video, rounded up to the next 5 s; about 12 min per request
// fal doesn't say what happens when the audio and the video differ in length, so every piece we
// send has a video and an audio of exactly the same length.
//
// A presenter clip (hook ~5 s, body ~15–25 s) is cut into `count` pieces of 2–10 s; the new
// voice-over is cut at the same times. The worker joins the lip-synced pieces again.

export const lipsyncLimits = {
  minSeconds: 2,
  maxSeconds: 10,
  /** fal bills each piece rounded up to this many seconds. */
  billSeconds: 5,
} as const;

/** Voice-overs can come out longer than the text estimate: plan pieces for 40% more. */
const ROOM = 1.4;

/** How many pieces a part whose voice-over should take `estimatedSeconds` is cut into. */
export function lipsyncPieceCount(estimatedSeconds: number) {
  const seconds = Math.max(1, estimatedSeconds) * ROOM;
  return Math.max(1, Math.ceil(seconds / lipsyncLimits.maxSeconds));
}

/** The longest voice-over `count` pieces can carry. */
export const maxLipsyncSeconds = (count: number) => count * lipsyncLimits.maxSeconds;

const ms = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Lengths of `count` pieces (each 2–10 s) for a voice-over of `seconds`, as many whole 5 s /
 * 10 s pieces as possible (cheapest on fal). A voice-over shorter than 2 s a piece is padded
 * with silence, so the pieces may add up to more than `seconds`. null when `seconds` is longer
 * than `count` pieces can carry.
 */
export function splitLipsyncPieces(seconds: number, count: number): number[] | null {
  const { minSeconds, maxSeconds, billSeconds } = lipsyncLimits;
  if (!Number.isInteger(count) || count < 1) return null;
  let left = ms(Math.max(seconds, minSeconds * count));
  if (left > maxLipsyncSeconds(count)) return null;
  const pieces: number[] = [];
  for (let index = 0; index < count; index++) {
    const after = count - index - 1;
    if (after === 0) {
      pieces.push(left);
      break;
    }
    // what this piece may take while leaving 2 s for each piece after it
    const room = left - minSeconds * after;
    const whole = Math.floor(room / billSeconds) * billSeconds;
    const piece = whole >= billSeconds ? Math.min(maxSeconds, whole) : Math.min(maxSeconds, room);
    pieces.push(ms(piece));
    left = ms(left - piece);
  }
  return pieces;
}

/** The seconds fal bills for these pieces (each rounded up to 5 s). */
export const billedLipsyncSeconds = (pieces: number[]) =>
  pieces.reduce(
    (sum, piece) =>
      sum + Math.ceil(piece / lipsyncLimits.billSeconds - 1e-9) * lipsyncLimits.billSeconds,
    0,
  );
