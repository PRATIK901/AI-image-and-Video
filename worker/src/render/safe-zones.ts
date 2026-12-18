// Safe zones: where captions, the logo and labels may go, so Instagram / Facebook Reels (and
// YouTube Shorts) don't cover them with their buttons, caption text and profile row.
//
// 9:16 (Reels / Stories / Shorts): keep the top 14%, the bottom 35% and 6% on each side free of
// text and logos. These are the figures Meta has given for Reels ads (≈ 250 px top, 670 px
// bottom, 65 px sides at 1080x1920). Meta's page could not be opened on 2026-12-18 to re-check
// them: see DOCUMENTATION.md. 4:5 and 1:1 play in feeds, where the apps lay little over the
// video: a small margin is enough (our own choice).

export type Size = { width: number; height: number };

export const safeZones = {
  tall: { top: 0.14, bottom: 0.35, side: 0.06 },
  feed: { top: 0.06, bottom: 0.1, side: 0.05 },
} as const;

/** The safe rectangle of a frame, in pixels. */
export function safeArea({ width, height }: Size) {
  const zone = height / width > 1.5 ? safeZones.tall : safeZones.feed;
  const top = Math.round(height * zone.top);
  const bottom = Math.round(height * (1 - zone.bottom));
  const left = Math.round(width * zone.side);
  const right = Math.round(width * (1 - zone.side));
  return { top, bottom, left, right, width: right - left, height: bottom - top };
}
