import type { RenderTaskInput } from "@/lib/generation-inputs";

// When each part of the ad plays (pure; tested in timeline.test.ts):
//
//   | hook (its voice-over length) | body (voice length, B-roll cutaways inside) | end card |
//
// Cutaways spread evenly over the body, away from its first second (the presenter first)
// and its end (the call to action on the presenter), alternating full screen and
// picture-in-picture.

export type Format = RenderTaskInput["format"];

export const frameSizes: Record<Format, { width: number; height: number }> = {
  "9:16": { width: 1080, height: 1920 },
  "4:5": { width: 1080, height: 1350 },
  "1:1": { width: 1080, height: 1080 },
};

export const FPS = 30;
export const END_CARD_SECONDS = 2.5;
const CUTAWAY = { min: 1.2, max: 2.8, skipStart: 1, skipEnd: 1.5, minBody: 4 };

export type Cutaway = {
  /** Which B-roll clip (index into input.broll). */
  clip: number;
  /** Seconds from the start of the body. */
  start: number;
  duration: number;
  layout: "full" | "pip";
};

export type Timeline = {
  hook: { start: number; duration: number };
  body: { start: number; duration: number };
  cutaways: Cutaway[];
  endCard: { start: number; duration: number } | null;
  total: number;
};

export function planTimeline(lengths: {
  hook: number;
  body: number;
  broll: number[];
  endCard: boolean;
}): Timeline {
  const hook = { start: 0, duration: lengths.hook };
  const body = { start: lengths.hook, duration: lengths.body };
  const end = lengths.hook + lengths.body;
  const endCard = lengths.endCard ? { start: end, duration: END_CARD_SECONDS } : null;
  return {
    hook,
    body,
    cutaways: planCutaways(lengths.body, lengths.broll),
    endCard,
    total: end + (endCard?.duration ?? 0),
  };
}

function planCutaways(body: number, clips: number[]): Cutaway[] {
  if (clips.length === 0 || body < CUTAWAY.minBody) return [];
  const room = body - CUTAWAY.skipStart - CUTAWAY.skipEnd;
  const slot = room / clips.length;
  return clips.flatMap((clipSeconds, clip) => {
    const duration = round(Math.min(CUTAWAY.max, clipSeconds, slot * 0.7));
    if (duration < CUTAWAY.min) return [];
    const start = round(CUTAWAY.skipStart + slot * clip + (slot - duration) / 2);
    return [
      { clip, start, duration, layout: clip % 2 === 0 ? ("full" as const) : ("pip" as const) },
    ];
  });
}

const round = (value: number) => Math.round(value * 1000) / 1000;
