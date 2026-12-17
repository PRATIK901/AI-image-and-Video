"use client";

import { useEffect, useRef } from "react";

type LazyVideoProps = {
  src: string;
  poster: string;
  /** false = keep the video paused (wall paused, or reduced motion). */
  playing: boolean;
  className?: string;
};

type NavigatorWithConnection = Navigator & { connection?: { saveData?: boolean } };

// Muted, looping video that only downloads and plays while it is on screen.
// Until then (or if it can't play) the poster image is shown.
// Skips videos entirely when the visitor has "data saver" turned on.
export function LazyVideo({ src, poster, playing, className }: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const saveData = (navigator as NavigatorWithConnection).connection?.saveData === true;
    if (!playing || saveData) {
      video.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          if (!video.getAttribute("src")) video.src = src; // first time: start downloading
          video.muted = true; // browsers only autoplay muted videos
          video.play().catch(() => {
            // Autoplay blocked or file missing: the poster stays visible.
          });
        } else {
          video.pause(); // off screen: save battery and data
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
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
