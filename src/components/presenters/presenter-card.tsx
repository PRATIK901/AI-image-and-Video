"use client";

import { HeartIcon, PauseIcon, PlayIcon, UserRoundIcon } from "lucide-react";
import { useRef, useState } from "react";
import { labelOf } from "@config/labels";
import { presenterAgeRanges, presenterLanguages, presenterSettings } from "@config/presenters";
import { cn } from "@/lib/utils";
import type { LibraryPresenter } from "@/lib/presenter-filters";

// One presenter in the library: portrait, "AI" label, ♥ favourite, and the idle preview clip
// (plays on mouse hover, or with the play button on phones / keyboards). The clip is muted,
// only loaded when asked for, and never starts by itself for reduced-motion users.

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PresenterCard({
  presenter,
  favorite,
  onFavorite,
}: {
  presenter: LibraryPresenter;
  favorite: boolean;
  onFavorite: (favorite: boolean) => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  function play() {
    const clip = video.current;
    if (!clip) return;
    clip.play().then(
      () => setPlaying(true),
      () => setPlaying(false), // e.g. the file isn't there
    );
  }
  function stop() {
    const clip = video.current;
    if (!clip) return;
    clip.pause();
    clip.currentTime = 0;
    setPlaying(false);
  }

  const details = [
    presenter.ethnicity,
    labelOf(presenterAgeRanges, presenter.ageRange),
    labelOf(presenterSettings, presenter.setting),
  ].filter(Boolean);
  const languages = presenter.languages.map((id) => labelOf(presenterLanguages, id)).join(" · ");

  return (
    <article
      className="group relative aspect-[9/16] overflow-hidden rounded-2xl border border-border bg-surface-elevated"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && !reducedMotion()) play();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") stop();
      }}
    >
      {presenter.imageUrl ? (
        // Portrait from our storage: plain <img>.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={presenter.imageUrl}
          alt={`${presenter.name}, AI presenter`}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <UserRoundIcon aria-hidden className="size-10 text-muted-foreground" />
          <span className="sr-only">{presenter.name}, AI presenter</span>
        </div>
      )}

      {presenter.videoUrl && (
        <video
          ref={video}
          src={presenter.videoUrl}
          poster={presenter.imageUrl ?? undefined}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          className={cn(
            "absolute inset-0 size-full object-cover transition-opacity duration-300 motion-reduce:transition-none",
            playing ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      {/* Rule 5: every presenter is labelled as AI. */}
      <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
        AI
      </span>

      <button
        type="button"
        aria-pressed={favorite}
        aria-label={
          favorite
            ? `Remove ${presenter.name} from favourites`
            : `Add ${presenter.name} to favourites`
        }
        onClick={() => onFavorite(!favorite)}
        className="absolute top-1 right-1 grid size-11 place-items-center rounded-full text-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="grid size-8 place-items-center rounded-full bg-black/55 backdrop-blur">
          <HeartIcon aria-hidden className={cn("size-4", favorite && "fill-danger text-danger")} />
        </span>
      </button>

      <div className="absolute inset-x-0 bottom-0 space-y-0.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-3 pt-10 text-white">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate font-heading text-base font-semibold">{presenter.name}</h2>
          {presenter.videoUrl && (
            <button
              type="button"
              onClick={() => (playing ? stop() : play())}
              aria-label={`${playing ? "Stop" : "Play"} ${presenter.name}'s preview`}
              className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {playing ? (
                <PauseIcon aria-hidden className="size-4" />
              ) : (
                <PlayIcon aria-hidden className="size-4" />
              )}
            </button>
          )}
        </div>
        <p className="truncate text-xs text-white/80">{details.join(" · ")}</p>
        <p className="truncate text-xs text-white/60">{languages}</p>
      </div>
    </article>
  );
}
