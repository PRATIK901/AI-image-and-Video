"use client";

import { HeartIcon, SearchXIcon } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  presenterAgeRanges,
  presenterGenders,
  presenterLanguages,
  presenterRegions,
  presenterSettings,
} from "@config/presenters";
import { setPresenterFavorite } from "@/app/(dashboard)/app/presenters/actions";
import { nativeSelectClass } from "@/components/dashboard/form-parts";
import { PresenterCard } from "@/components/presenters/presenter-card";
import { Button } from "@/components/ui/button";
import {
  activeFilterCount,
  filterPresenters,
  noFilters,
  type LibraryPresenter,
  type PresenterFilters,
} from "@/lib/presenter-filters";
import { cn } from "@/lib/utils";

// The presenter library: filters (gender, age, region, setting, language, favourites) above a
// grid of PresenterCards. Favourites change at once and are saved in the background.
// With `onSelect` (create-ad wizard) a card can also be chosen.

type SelectFilter = Exclude<keyof PresenterFilters, "favoritesOnly">;

const selects: {
  key: SelectFilter;
  label: string;
  any: string;
  options: readonly { id: string; label: string }[];
}[] = [
  { key: "gender", label: "Gender", any: "All genders", options: presenterGenders },
  { key: "age", label: "Age", any: "All ages", options: presenterAgeRanges },
  { key: "region", label: "Region", any: "All regions", options: presenterRegions },
  { key: "setting", label: "Setting", any: "All settings", options: presenterSettings },
  { key: "language", label: "Language", any: "All languages", options: presenterLanguages },
];

export function PresenterBrowser({
  presenters,
  initialFavorites,
  initialFilters,
  selectedId,
  onSelect,
}: {
  presenters: LibraryPresenter[];
  initialFavorites: string[];
  /** Filters to start with (e.g. the ad's language). */
  initialFilters?: Partial<PresenterFilters>;
  selectedId?: string | null;
  onSelect?: (presenter: LibraryPresenter) => void;
}) {
  const id = useId();
  const [filters, setFilters] = useState<PresenterFilters>({
    ...noFilters,
    ...initialFilters,
  });
  const [favorites, setFavorites] = useState<ReadonlySet<string>>(() => new Set(initialFavorites));

  const shown = useMemo(
    () => filterPresenters(presenters, filters, favorites),
    [presenters, filters, favorites],
  );
  const active = activeFilterCount(filters);

  function changeFavorite(presenter: LibraryPresenter, favorite: boolean) {
    const update = (on: boolean) =>
      setFavorites((current) => {
        const next = new Set(current);
        if (on) next.add(presenter.id);
        else next.delete(presenter.id);
        return next;
      });
    update(favorite); // show it at once
    const saving = setPresenterFavorite(presenter.id, favorite).catch(() => ({
      error: "Couldn't save your favourite. Check your connection.",
    }));
    void saving.then((result) => {
      if ("error" in result) {
        update(!favorite); // put it back
        toast.error(result.error, { id: "favorite" });
      } else {
        toast.success(
          favorite
            ? `${presenter.name} added to your favourites.`
            : `${presenter.name} removed from your favourites.`,
          { id: "favorite" }, // several hearts in a row share one toast
        );
      }
    });
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="Filter presenters"
        className="grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-3 sm:grid-cols-3 sm:p-4 lg:grid-cols-6"
      >
        {selects.map((select) => (
          <div key={select.key} className="min-w-0 space-y-1">
            <label
              htmlFor={`${id}-${select.key}`}
              className="text-xs font-medium text-muted-foreground"
            >
              {select.label}
            </label>
            <select
              id={`${id}-${select.key}`}
              value={filters[select.key]}
              onChange={(event) =>
                setFilters((current) => ({ ...current, [select.key]: event.target.value }))
              }
              className={nativeSelectClass}
            >
              <option value="all">{select.any}</option>
              {select.options.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        ))}
        <div className="flex items-end">
          <Button
            type="button"
            variant="outline"
            aria-pressed={filters.favoritesOnly}
            onClick={() =>
              setFilters((current) => ({ ...current, favoritesOnly: !current.favoritesOnly }))
            }
            className={cn("h-10 w-full", filters.favoritesOnly && "border-danger/60 bg-danger/10")}
          >
            <HeartIcon
              aria-hidden
              className={cn(filters.favoritesOnly && "fill-danger text-danger")}
            />
            Favourites
          </Button>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {shown.length === presenters.length
            ? `${presenters.length} presenters`
            : `${shown.length} of ${presenters.length} presenters`}
          {" · "}
          {favorites.size} favourite{favorites.size === 1 ? "" : "s"}
        </p>
        {active > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setFilters(noFilters)}>
            Clear filters ({active})
          </Button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="grid place-items-center gap-3 rounded-2xl border border-dashed border-border p-10 text-center">
          <SearchXIcon aria-hidden className="size-8 text-muted-foreground" />
          <p className="font-medium">
            {filters.favoritesOnly && favorites.size === 0
              ? "No favourites yet. Tap ♥ on a presenter to keep them here."
              : "No presenters match these filters."}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => setFilters(noFilters)}>
            Clear filters
          </Button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((presenter) => (
            <li key={presenter.id}>
              <PresenterCard
                presenter={presenter}
                favorite={favorites.has(presenter.id)}
                onFavorite={(favorite) => changeFavorite(presenter, favorite)}
                selected={presenter.id === selectedId}
                onSelect={onSelect && (() => onSelect(presenter))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
