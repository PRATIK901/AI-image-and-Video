"use client";

import { PauseIcon, PlayIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import { sampleAds, type SampleAd } from "@config/samples";
import { siteConfig } from "@config/site";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Split the samples into 3 columns: 1st, 4th, 7th… go to column 1, and so on.
const columns = [0, 1, 2].map((column) => sampleAds.filter((_, index) => index % 3 === column));
// Each column scrolls at its own speed (seconds for one full loop).
const durations = ["42s", "56s", "48s"];

function PhoneCard({
  ad,
  playing,
  duplicate,
}: {
  ad: SampleAd;
  playing: boolean;
  duplicate: boolean;
}) {
  return (
    // The second copy of each column exists only to make the loop seamless: hide it from screen readers.
    <div className="pb-3 sm:pb-4" aria-hidden={duplicate || undefined}>
      <figure className="relative aspect-[9/16] overflow-hidden rounded-[1.1rem] border-2 border-surface-elevated bg-surface shadow-2xl ring-1 shadow-black/60 ring-white/10 sm:rounded-[1.75rem] sm:border-4">
        <LazyVideo
          src={ad.video}
          poster={ad.poster}
          playing={playing}
          className="absolute inset-0 size-full object-cover"
        />
        {/* Phone "notch" */}
        <span
          aria-hidden
          className="absolute top-1.5 left-1/2 h-1.5 w-8 -translate-x-1/2 rounded-full bg-black/70 sm:top-2 sm:h-2 sm:w-14"
        />
        <figcaption className="absolute inset-x-1.5 top-4 flex items-center justify-between gap-1 sm:inset-x-3 sm:top-6">
          <span className="sr-only">
            Sample ad: {ad.title}, {ad.category}, in {ad.language}. AI-generated.
          </span>
          <span
            aria-hidden
            className="truncate rounded-full bg-black/55 px-1.5 py-0.5 text-[9px] font-medium text-white backdrop-blur sm:px-2 sm:text-xs"
          >
            {ad.language}
          </span>
          <span
            aria-hidden
            title="AI-generated"
            className="rounded-full bg-black/55 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-white/80 uppercase backdrop-blur sm:text-[10px]"
          >
            AI
          </span>
        </figcaption>
      </figure>
    </div>
  );
}

// 3 columns of phone mockups that scroll slowly upward forever, at different speeds.
// Pause button for accessibility (moving content must be stoppable). With reduced
// motion turned on, nothing moves and only poster images are shown.
export function VideoWall({ className }: { className?: string }) {
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion() === true;
  const moving = !paused && !reduceMotion;

  return (
    <div className={cn("relative", className)}>
      {/* Soft glow behind the phones */}
      <div
        aria-hidden
        className="absolute inset-x-8 inset-y-16 -z-10 rounded-full bg-brand-gradient opacity-25 blur-3xl"
      />
      <section
        aria-label={`Sample ads made with ${siteConfig.name}`}
        className="grid h-[440px] grid-cols-3 gap-3 overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)] sm:h-[580px] sm:gap-4 lg:h-[660px]"
      >
        {columns.map((ads, column) => (
          <div key={column} className={cn("min-w-0", column === 1 && "-mt-20")}>
            <div
              className="animate-marquee-up motion-reduce:animate-none"
              style={
                {
                  "--marquee-duration": durations[column],
                  animationPlayState: moving ? "running" : "paused",
                } as React.CSSProperties
              }
            >
              {[false, true].map((duplicate) =>
                ads.map((ad) => (
                  <PhoneCard
                    key={`${duplicate ? "copy" : "main"}-${ad.id}`}
                    ad={ad}
                    playing={moving}
                    duplicate={duplicate}
                  />
                )),
              )}
            </div>
          </div>
        ))}
      </section>

      {/* Hidden with CSS (not removed) for reduced motion, so server and browser HTML match. */}
      <Button
        variant="glow"
        size="icon-sm"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play sample ads" : "Pause sample ads"}
        className="absolute right-2 bottom-2 rounded-full motion-reduce:hidden"
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
      </Button>
    </div>
  );
}
