"use client";

import { CheckIcon, HeartIcon, PauseIcon, PlayIcon, UserRoundIcon } from "lucide-react";
import { motion } from "motion/react";
import { useRef, useState } from "react";
import { labelOf } from "@config/labels";
import { presenterAgeRanges, presenterLanguages, presenterSettings } from "@config/presenters";
import { cn } from "@/lib/utils";
import type { LibraryPresenter } from "@/lib/presenter-filters";

// One presenter in the library: portrait, "AI" label, ♥ favourite, and the idle preview clip
// (plays on mouse hover, or with the play button on phones / keyboards). The clip is muted,
// only loaded when asked for, and never starts by itself for reduced-motion users.
// With `onSelect` (create-ad wizard) the whole card is also a "choose this presenter" button.

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function PresenterCard({
  presenter,
  favorite = false,
  onFavorite,
  selected = false,
  onSelect,
}: {
  presenter: LibraryPresenter;
  favorite?: boolean;
  /** Shows the ♥ button. */
  onFavorite?: (favorite: boolean) => void;
  selected?: boolean;
  onSelect?: () => void;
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
      className={cn(
        "group relative aspect-[9/16] card-hover overflow-hidden rounded-2xl border bg-surface-elevated",
        selected ? "border-brand-violet ring-2 ring-brand-violet" : "border-border",
      )}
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
          className="absolute inset-0 size-full card-zoom object-cover"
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
            "absolute inset-0 size-full card-zoom object-cover transition-opacity duration-300 motion-reduce:transition-none",
            playing ? "opacity-100" : "opacity-0",
          )}
        />
      )}

      {onSelect && (
        // Under the other buttons: a click anywhere else on the card chooses the presenter.
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`Choose ${presenter.name}`}
          onClick={onSelect}
          className="absolute inset-0 rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
        />
      )}
      {selected && (
        <span className="pointer-events-none absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-brand-violet text-white shadow-lg">
          <CheckIcon aria-hidden className="size-6" />
        </span>
      )}

      {/* Rule 5: every presenter is labelled as AI. */}
      <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
        AI
      </span>

      {onFavorite && (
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
          <span className="grid size-8 place-items-center rounded-full bg-black/55 backdrop-blur transition-colors hover:bg-black/75 motion-reduce:transition-none">
            {/* a little heartbeat when it turns red (not when the page opens) */}
            <motion.span
              initial={false}
              animate={{ scale: favorite ? [1, 1.45, 0.9, 1] : 1 }}
              transition={{ duration: 0.4 }}
            >
              <HeartIcon
                aria-hidden
                className={cn("size-4", favorite && "fill-danger text-danger")}
              />
            </motion.span>
          </span>
        </button>
      )}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-0.5 bg-gradient-to-t from-black/85 via-black/50 to-transparent p-3 pt-10 text-white">
        <div className="flex items-center justify-between gap-2">
          <h2 className="truncate font-heading text-base font-semibold">{presenter.name}</h2>
          {presenter.videoUrl && (
            <button
              type="button"
              onClick={() => (playing ? stop() : play())}
              aria-label={`${playing ? "Stop" : "Play"} ${presenter.name}'s preview`}
              className="pointer-events-auto grid size-9 shrink-0 place-items-center rounded-full bg-white/15 backdrop-blur focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:size-11"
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
