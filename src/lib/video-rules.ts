// Which preview videos may play by themselves. Pure rules (tested); the browser part that
// watches the screen is src/lib/video-in-view.ts.

/** What the browser tells us about the connection (Android / Chrome; iPhones tell nothing). */
export type ConnectionInfo = { saveData?: boolean; effectiveType?: string; type?: string };

/** "none" = posters only, "one" = only the video most in view, "all" = every visible one. */
export type PlayMode = "none" | "one" | "all";

/**
 * Data saver or a 2G-like connection: posters only. Phones, tablets, mobile data and 3G-like
 * connections: one video at a time. A phone always counts as "maybe on mobile data", because
 * iPhones don't say whether they are.
 */
export function playMode(connection: ConnectionInfo | undefined, handheld: boolean): PlayMode {
  if (connection?.saveData || connection?.effectiveType?.includes("2g")) return "none";
  if (handheld || connection?.type === "cellular" || connection?.effectiveType === "3g") {
    return "one";
  }
  return "all";
}

/** Should players wait with downloading until the viewer presses play? */
export const isSlowConnection = (connection: ConnectionInfo | undefined) =>
  connection?.saveData === true || /2g|3g/.test(connection?.effectiveType ?? "");

export type VideoPosition<Id> = {
  id: Id;
  /** How much of the video is on screen, 0–1. */
  visible: number;
  /** Distance of its middle from the middle of the screen, in screen heights. */
  distance: number;
};

/** At least this much of a video must be on screen before it may start. */
const minVisible = 0.5;
/** Head start of the video that is already playing, so it doesn't switch at every small scroll. */
const keepPlaying = 0.25;

/** The one video to play: well on screen and closest to the middle. null = none. */
export function pickVideo<Id>(videos: VideoPosition<Id>[], current: Id | null): Id | null {
  let best: { id: Id; score: number } | null = null;
  for (const video of videos) {
    if (video.visible < minVisible) continue;
    const score = video.visible - video.distance + (video.id === current ? keepPlaying : 0);
    if (!best || score > best.score) best = { id: video.id, score };
  }
  return best?.id ?? null;
}
