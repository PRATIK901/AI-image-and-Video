"use client";

import { SearchIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { adDateRanges, adLibrary, adSorts } from "@config/ad-library";
import { appHref } from "@config/app";
import { adTiers } from "@config/pricing";
import { scriptLanguages } from "@config/scripts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adFiltersQuery, isFiltered, type AdFilters } from "@/lib/ad-library";
import { cn } from "@/lib/utils";

// The library's filter bar (/app/ads): search (ad name or hook), product, language, tier, date
// and sort. Every change updates the address (?tier=hd&q=serum…), and the page loads the
// matching ads on the server. The search waits until typing pauses.

const ALL = "all";
type Option = { value: string; label: string };

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1">
      <span id={id} className="text-xs text-muted-foreground">
        {label}
      </span>
      <Select items={options} value={value} onValueChange={(next) => next && onChange(next)}>
        <SelectTrigger className="w-full" aria-labelledby={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function LibraryFilters({
  filters,
  products,
  count,
  more,
}: {
  filters: AdFilters;
  products: { id: string; name: string }[];
  /** Ads shown with these filters, and whether there are more. */
  count: number;
  more: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [search, setSearch] = useState(filters.q);
  // the last search we put in the address, and the address's search we last saw
  const [sent, setSent] = useState(filters.q);
  const [seen, setSeen] = useState(filters.q);
  const timer = useRef<number | undefined>(undefined);

  // the address changed from elsewhere (back button, "Clear"): show its search, but never
  // undo letters typed while our own search was loading
  if (filters.q !== seen) {
    setSeen(filters.q);
    if (filters.q !== sent) setSearch(filters.q);
  }
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function go(change: Partial<AdFilters>) {
    // a new filter starts again from the first page of results
    const query = adFiltersQuery({ ...filters, show: adLibrary.pageSize, ...change });
    if (change.q !== undefined) setSent(change.q);
    startTransition(() => {
      router.replace(query ? `${appHref("ads")}?${query}` : appHref("ads"), { scroll: false });
    });
  }

  function typed(text: string) {
    setSearch(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => go({ q: text.trim() }), 350);
  }

  const pick =
    <K extends keyof AdFilters>(key: K) =>
    (value: string) =>
      go({ [key]: value === ALL ? undefined : value } as Partial<AdFilters>);

  return (
    <div
      role="search"
      aria-busy={pending}
      className={cn("space-y-3", pending && "opacity-70 motion-reduce:opacity-100")}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          window.clearTimeout(timer.current);
          go({ q: search.trim() });
        }}
        className="relative"
      >
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          type="search"
          value={search}
          maxLength={adLibrary.maxSearch}
          onChange={(event) => typed(event.target.value)}
          placeholder="Search by ad name or hook"
          aria-label="Search ads"
          className="pl-9"
        />
      </form>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        <FilterSelect
          label="Product"
          value={filters.product ?? ALL}
          options={[
            { value: ALL, label: "All products" },
            ...products.map((product) => ({ value: product.id, label: product.name })),
          ]}
          onChange={pick("product")}
        />
        <FilterSelect
          label="Language"
          value={filters.language ?? ALL}
          options={[
            { value: ALL, label: "All languages" },
            ...scriptLanguages.map((language) => ({ value: language.id, label: language.name })),
          ]}
          onChange={pick("language")}
        />
        <FilterSelect
          label="Tier"
          value={filters.tier ?? ALL}
          options={[
            { value: ALL, label: "All tiers" },
            ...adTiers.map((tier) => ({ value: tier.id, label: tier.label })),
          ]}
          onChange={pick("tier")}
        />
        <FilterSelect
          label="Date"
          value={filters.date}
          options={adDateRanges.map((range) => ({ value: range.id, label: range.label }))}
          onChange={(value) => go({ date: value as AdFilters["date"] })}
        />
        <FilterSelect
          label="Sort"
          value={filters.sort}
          options={adSorts.map((sort) => ({ value: sort.id, label: sort.label }))}
          onChange={(value) => go({ sort: value as AdFilters["sort"] })}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p role="status" aria-live="polite" className="text-muted-foreground">
          {more ? `${count}+ ads` : count === 1 ? "1 ad" : `${count} ads`}
          {isFiltered(filters) && " match"}
        </p>
        {isFiltered(filters) && (
          <Button
            size="sm"
            variant="ghost"
            nativeButton={false}
            render={<Link href={appHref("ads")} scroll={false} />}
          >
            <XIcon aria-hidden />
            Clear filters
          </Button>
        )}
      </div>
    </div>
  );
}
