"use client";

import { browserConnection, watchConnection } from "@/lib/use-connection";
import { pickVideo, playMode } from "@/lib/video-rules";

// Plays the muted preview videos (LazyVideo) that may play now: on phones and on mobile data
// only the one most in view, on computers every visible one, with data saver none. One shared
// watcher for the whole page, so the videos know about each other. Rules: video-rules.ts.

// Same width as Tailwind's `touch:` variant (globals.css): phones, tablets and touch screens.
const handheldQuery = "(pointer: coarse), (width < 64rem)";
/** Wait this long after scrolling before starting one, so flicking past downloads nothing. */
const settleMs = 200;

type Watched = { src: string; visible: number };

const videos = new Map<HTMLVideoElement, Watched>();
let observer: IntersectionObserver | null = null;
let stopWatching: (() => void) | null = null;
let current: HTMLVideoElement | null = null;
let timer: number | undefined;
/** A video the visitor started (with sound): previews wait until it stops. */
let player: HTMLVideoElement | null = null;

function start(video: HTMLVideoElement, src: string) {
  if (video.getAttribute("src") !== src) video.src = src; // first time: start downloading
  if (!video.paused) return;
  video.muted = true; // browsers only autoplay muted videos
  video.play().catch(() => {
    // Autoplay blocked or file missing: the poster stays visible.
  });
}

const mode = () =>
  player ? "none" : playMode(browserConnection(), window.matchMedia(handheldQuery).matches);

function playOne() {
  if (mode() !== "one") return;
  const middle = window.innerHeight / 2;
  const positions = [...videos]
    .filter(([, { visible }]) => visible > 0)
    .map(([id, { visible }]) => {
      const box = id.getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - middle) / window.innerHeight;
      return { id, visible, distance };
    });
  current = pickVideo(positions, current);
  for (const [video, { src }] of videos) {
    if (video === current) start(video, src);
    else video.pause();
  }
}

function update() {
  window.clearTimeout(timer);
  const now = mode();
  if (now !== "one") current = null;
  for (const [video, { src, visible }] of videos) {
    if (now === "all" && visible > 0) start(video, src);
    // off screen (or not allowed now): save battery and data
    else if (now !== "one" || visible === 0) video.pause();
  }
  if (now === "one") timer = window.setTimeout(playOne, settleMs);
}

function connect() {
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const watched = videos.get(entry.target as HTMLVideoElement);
        if (watched) watched.visible = entry.isIntersecting ? entry.intersectionRatio : 0;
      }
      update();
    },
    { threshold: [0, 0.1, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1] },
  );
  const media = window.matchMedia(handheldQuery);
  media.addEventListener("change", update);
  const stopConnection = watchConnection(update);
  stopWatching = () => {
    media.removeEventListener("change", update);
    stopConnection();
  };
}

/** Lets a muted preview play while it is in view. Returns the function that stops it. */
export function playInView(video: HTMLVideoElement, src: string): () => void {
  if (!observer) connect();
  videos.set(video, { src, visible: 0 });
  observer?.observe(video);
  return () => {
    observer?.unobserve(video);
    videos.delete(video);
    video.pause();
    if (videos.size > 0) {
      update(); // another one may play now
      return;
    }
    window.clearTimeout(timer);
    observer?.disconnect();
    observer = null;
    stopWatching?.();
    current = null;
  };
}

/** The visitor pressed play on a video: stop the one that was playing, and the previews. */
export function playerStarted(video: HTMLVideoElement) {
  if (player && player !== video) player.pause();
  player = video;
  update();
}

/** It was paused, ended or closed: the previews may go on. */
export function playerStopped(video: HTMLVideoElement) {
  if (player !== video) return;
  player = null;
  update();
}
