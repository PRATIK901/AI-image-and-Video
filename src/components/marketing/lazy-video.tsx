"use client";

import { useEffect, useRef } from "react";
import { playInView } from "@/lib/video-in-view";

type LazyVideoProps = {
  src: string;
  poster: string;
  /** false = keep the video paused (wall paused, or reduced motion). */
  playing: boolean;
  className?: string;
};

// Muted, looping video that only downloads and plays while it is on screen. On phones and on
// mobile data only the one most in view plays, with "data saver" none (src/lib/video-in-view.ts).
// Until then (or if it can't play) the poster image is shown.
export function LazyVideo({ src, poster, playing, className }: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (video && playing) return playInView(video, src);
  }, [src, playing]);

  return (
    <video
      ref={ref}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-hidden
      className={className}
    />
  );
}
