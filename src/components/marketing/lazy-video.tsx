"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { playInView } from "@/lib/video-in-view";

type LazyVideoProps = {
  src: string;
  /** Picture in /public, shown until the video plays (and instead of it for reduced motion). */
  poster: string;
  /** false = keep the video paused (wall paused, or reduced motion). */
  playing: boolean;
  /** How wide it is shown, for next/image to pick the poster size. */
  sizes?: string;
  className?: string;
};

// Muted, looping preview that fills its parent (which needs `relative`). It only downloads and
// plays while it is on screen; on phones and on mobile data only the one most in view plays,
// with "data saver" none (src/lib/video-in-view.ts).
// The poster is a lazy next/image under the video, not the video's `poster` attribute: posters
// far down the page then wait until they are near the screen, and come in the size the phone
// needs. A video without a frame yet is see-through, so the poster shows until it plays.
// Decorative and silent (aria-hidden): the card around it names the ad.
export function LazyVideo({
  src,
  poster,
  playing,
  sizes = "(min-width: 1024px) 240px, 45vw",
  className,
}: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (video && playing) return playInView(video, src);
  }, [src, playing]);

  return (
    <>
      <Image src={poster} alt="" fill sizes={sizes} className={cn("object-cover", className)} />
      <video
        ref={ref}
        muted
        loop
        playsInline
        preload="none"
        aria-hidden
        className={cn("absolute inset-0 size-full object-cover", className)}
      />
    </>
  );
}
