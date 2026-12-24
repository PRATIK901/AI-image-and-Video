"use client";

import { PlayIcon, XIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useState } from "react";
import {
  showcaseAspects,
  showcaseCategories,
  showcaseLanguages,
  showcaseTiers,
  type ShowcaseItem,
} from "@config/showcase";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { ShowcasePlayer } from "@/components/marketing/showcase-player";
import { TierBadge } from "@/components/marketing/tier-badge";
import { VideoChip } from "@/components/marketing/phone-frame";
import { Button } from "@/components/ui/button";
import { useCanHover } from "@/lib/use-can-hover";
import { cn } from "@/lib/utils";

// The filter groups shown above the gallery. `key` is the ShowcaseItem field it filters on.
const filterGroups = [
  { key: "category", label: "Category", options: showcaseCategories },
  { key: "language", label: "Language", options: showcaseLanguages },
  { key: "aspect", label: "Format", options: showcaseAspects },
  { key: "tier", label: "Quality", options: showcaseTiers },
] as const;

type FilterKey = (typeof filterGroups)[number]["key"];
/** null = "All". */
type Filters = Record<FilterKey, string | null>;

const noFilters: Filters = { category: null, language: null, aspect: null, tier: null };

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none touch:min-h-11 touch:min-w-11",
        active
          ? "border-transparent bg-brand-gradient font-medium text-primary-foreground"
          : "border-border bg-white/[0.03] text-muted-foreground hover:border-border-strong hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

// One gallery tile. Plays muted on hover/focus with a mouse, or while on screen on
// touch devices. Click/tap opens the player.
function ShowcaseCard({
  item,
  canHover,
  onOpen,
}: {
  item: ShowcaseItem;
  canHover: boolean | null;
  onOpen: () => void;
}) {
  const reduceMotion = useReducedMotion() === true;
  const [active, setActive] = useState(false);
  // Nothing plays until we know the device type (avoids loading every video on desktop).
  const playing = !reduceMotion && canHover !== null && (canHover ? active : true);

  return (
    <button
      type="button"
      onClick={onOpen}
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={() => setActive(false)}
      aria-haspopup="dialog"
      className="group relative block w-full overflow-hidden rounded-2xl bg-surface ring-1 ring-white/10 transition-shadow duration-300 hover:glow-brand focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      style={{ aspectRatio: item.aspect.replace(":", " / ") }}
    >
      <LazyVideo
        src={item.video}
        poster={item.poster}
        playing={playing}
        sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
        className="transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
      />
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/75 to-transparent"
      />
      {/* The button's name is its visible text (title first, so screen readers start with it),
          plus a few hidden words. No aria-label: it must contain what sighted people read. */}
      <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 text-left">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-white sm:text-base">
            {item.title}
          </span>
          <span className="block truncate text-xs text-white/70">
            {item.language} · {item.aspect}
          </span>
        </span>
        <span
          aria-hidden
          className="grid size-8 shrink-0 place-items-center rounded-full bg-black/45 text-white ring-1 ring-white/20 transition-transform duration-300 group-hover:scale-110 sm:size-9"
        >
          <PlayIcon className="size-4 fill-current" />
        </span>
      </span>
      <span className="absolute inset-x-2 top-2 flex items-start justify-between gap-1">
        <TierBadge tier={item.tier} onVideo />
        <VideoChip>
          AI<span className="sr-only">-generated</span>
        </VideoChip>
      </span>
      <span className="sr-only">, {item.category}. Watch with sound.</span>
    </button>
  );
}

type ShowcaseGalleryProps = {
  items: ShowcaseItem[];
  /** Show the filter chips (the /showcase page). The home page shows none. */
  filterable?: boolean;
  /** Columns on large screens: 4 (default) or 3 for short lists like the use-case pages. */
  maxColumns?: 3 | 4;
  className?: string;
};

const columnClasses = { 3: "md:columns-3", 4: "md:columns-3 lg:columns-4" };

// Masonry gallery of sample ads, with optional filters and a modal player.
export function ShowcaseGallery({
  items,
  filterable = false,
  maxColumns = 4,
  className,
}: ShowcaseGalleryProps) {
  const canHover = useCanHover();
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [selected, setSelected] = useState<ShowcaseItem | null>(null);
  const [open, setOpen] = useState(false);

  const visible = items.filter((item) =>
    filterGroups.every(({ key }) => filters[key] === null || item[key] === filters[key]),
  );
  const anyFilter = Object.values(filters).some((value) => value !== null);

  function setFilter(key: FilterKey, value: string | null) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <div className={className}>
      {filterable && (
        <div className="mb-8 space-y-3 rounded-2xl glass p-4 sm:p-5">
          {filterGroups.map((group) => (
            <div
              key={group.key}
              role="group"
              aria-labelledby={`filter-${group.key}`}
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4"
            >
              <span
                id={`filter-${group.key}`}
                className="w-20 shrink-0 text-xs font-semibold tracking-wide text-muted-foreground uppercase"
              >
                {group.label}
              </span>
              {/* Scrolls sideways on phones instead of wrapping into many rows */}
              <div className="-mx-4 flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                <Chip
                  active={filters[group.key] === null}
                  onClick={() => setFilter(group.key, null)}
                >
                  All
                </Chip>
                {group.options.map((option) => (
                  <Chip
                    key={option}
                    active={filters[group.key] === option}
                    onClick={() => setFilter(group.key, option)}
                  >
                    {option}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between gap-3 border-t border-border pt-3">
            <p aria-live="polite" className="text-sm text-muted-foreground">
              Showing {visible.length} of {items.length} ads
            </p>
            {anyFilter && (
              <Button variant="ghost" size="sm" onClick={() => setFilters(noFilters)}>
                <XIcon data-icon="inline-start" />
                Clear filters
              </Button>
            )}
          </div>
        </div>
      )}

      {visible.length > 0 ? (
        // CSS columns = masonry: tiles of different heights stack without gaps.
        <ul className={cn("columns-2 gap-3 sm:gap-4", columnClasses[maxColumns])}>
          {visible.map((item) => (
            <li key={item.id} className="mb-3 break-inside-avoid sm:mb-4">
              <ShowcaseCard
                item={item}
                canHover={canHover}
                onOpen={() => {
                  setSelected(item);
                  setOpen(true);
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl glass px-6 py-16 text-center">
          <p className="font-semibold">No ads match these filters yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">Try removing a filter.</p>
          <Button variant="outline" className="mt-5" onClick={() => setFilters(noFilters)}>
            Clear filters
          </Button>
        </div>
      )}

      <ShowcasePlayer item={selected} open={open} onOpenChange={setOpen} />
    </div>
  );
}
