"use client";

import { ClapperboardIcon, Link2Icon } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { adStates } from "@config/ad-library";
import { adHref } from "@config/app";
import { goDeeper } from "@/components/motion/page-transition";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { LibraryAd } from "@/server/ad-library";

// One ad in the library (/app/ads): the main ad's poster, which plays (muted) while the pointer
// is over the card or it has keyboard focus, and stops when it leaves. Nothing plays for
// people who asked for less motion or on touch screens (a tap opens the ad, it would only cost
// data), and the video only downloads on the first hover.

const badgeVariant = { ready: "new", failed: "destructive", rendering: "secondary" } as const;

export function LibraryCard({
  ad,
  languageName,
  tierName,
  date,
}: {
  ad: LibraryAd;
  languageName: string | null;
  tierName: string | null;
  /** "18 Dec 2026", made on the server. */
  date: string;
}) {
  const video = useRef<HTMLVideoElement>(null);

  function play() {
    const element = video.current;
    if (!element || !ad.preview) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!element.getAttribute("src")) element.src = ad.preview;
    element.muted = true;
    element.play().catch(() => {
      // blocked or missing: the poster stays
    });
  }

  function stop() {
    const element = video.current;
    if (!element) return;
    element.pause();
    if (element.readyState > 0) element.currentTime = 0;
  }

  const rendering = ad.state === "rendering";
  return (
    <article
      onPointerEnter={(event) => event.pointerType === "mouse" && play()}
      onPointerLeave={stop}
      onFocus={(event) => event.target.matches(":focus-visible") && play()}
      onBlur={stop}
      className="group relative card-hover overflow-hidden rounded-2xl border border-border bg-surface focus-within:ring-2 focus-within:ring-ring"
    >
      <div className="relative aspect-[9/16] overflow-hidden bg-surface-elevated">
        {ad.poster ? (
          // poster from our storage: plain <img>
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ad.poster}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full card-zoom object-cover"
          />
        ) : (
          <>
            <div aria-hidden className="absolute inset-0 bg-brand-gradient opacity-25" />
            <ClapperboardIcon
              aria-hidden
              className={cn(
                "absolute top-1/2 left-1/2 size-8 -translate-x-1/2 -translate-y-1/2 text-white/70",
                rendering && "animate-pulse motion-reduce:animate-none",
              )}
            />
          </>
        )}
        {ad.preview && (
          <video
            ref={video}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            className="absolute inset-0 size-full card-zoom object-cover opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:hidden"
          />
        )}
        <div className="absolute inset-x-2 top-2 flex justify-between gap-1">
          <Badge variant={badgeVariant[ad.state]}>{adStates[ad.state].label}</Badge>
          <span className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white/80 uppercase">
            AI
          </span>
        </div>
        {ad.shared && (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white">
            <Link2Icon aria-hidden className="size-3" />
            Shared
          </span>
        )}
      </div>
      <div className="space-y-1 p-3">
        <h3 className="truncate text-sm font-medium">
          {/* the whole card is the link (stretched over it) */}
          <Link
            href={adHref(ad.id)}
            transitionTypes={goDeeper}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            {ad.name}
          </Link>
        </h3>
        <p className="truncate text-xs text-muted-foreground">
          {[ad.productName, languageName, tierName].filter(Boolean).join(" · ")}
        </p>
        <p className="flex justify-between gap-2 text-[11px] text-muted-foreground">
          <span>
            {ad.total > 1 ? `${ad.ready} of ${ad.total} ready` : rendering ? "Being made" : ""}
          </span>
          <span>{date}</span>
        </p>
      </div>
    </article>
  );
}
