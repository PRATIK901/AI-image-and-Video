"use client";

import { useRouter } from "next/navigation";
import { useId, useTransition } from "react";
import { appHref } from "@config/app";
import { ledgerKinds, ledgerRanges } from "@config/billing";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ledgerFiltersQuery, type LedgerFilters } from "@/lib/billing";
import { cn } from "@/lib/utils";

// Filters of the credit history (/app/billing?kind=…&range=…): every change updates the
// address and the server loads the matching rows (from page 1 again).

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly { id: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  const items = options.map((option) => ({ value: option.id, label: option.label }));
  return (
    <div className="min-w-0 space-y-1">
      <span id={id} className="text-xs text-muted-foreground">
        {label}
      </span>
      <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
        <SelectTrigger className="w-full" aria-labelledby={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function LedgerFilters({ filters }: { filters: LedgerFilters }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function go(change: Partial<LedgerFilters>) {
    const query = ledgerFiltersQuery({ ...filters, page: 1, ...change });
    const href = query ? `${appHref("billing")}?${query}#history` : `${appHref("billing")}#history`;
    startTransition(() => router.replace(href, { scroll: false }));
  }

  return (
    <div
      aria-busy={pending}
      className={cn(
        "grid grid-cols-2 gap-2 sm:max-w-md",
        pending && "opacity-70 motion-reduce:opacity-100",
      )}
    >
      <FilterSelect
        label="Show"
        value={filters.kind}
        options={ledgerKinds}
        onChange={(kind) => go({ kind: kind as LedgerFilters["kind"] })}
      />
      <FilterSelect
        label="When"
        value={filters.range}
        options={ledgerRanges}
        onChange={(range) => go({ range: range as LedgerFilters["range"] })}
      />
    </div>
  );
}
