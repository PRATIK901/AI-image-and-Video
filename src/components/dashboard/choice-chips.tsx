"use client";

import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// A row of choices that look like chips: radio buttons (one choice) or checkboxes (several).
// The real inputs stay for keyboards and screen readers.

type Option<T> = { value: T; label: string; hint?: string };

const chipClass =
  "relative inline-flex min-h-10 touch:min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-white/[0.02] px-3.5 text-sm transition-colors hover:border-border-strong motion-reduce:transition-none has-[:checked]:border-brand-violet has-[:checked]:bg-brand-violet/15 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring";

export function ChoiceChips<T extends string | number>({
  legend,
  name,
  options,
  value,
  onChange,
  disabled,
}: {
  legend: string;
  name: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="min-w-0 space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label key={option.value} className={chipClass} title={option.hint}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="sr-only"
            />
            {value === option.value && (
              <CheckIcon aria-hidden className="size-3.5 text-brand-violet" />
            )}
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Checkbox cards with a title, a description and an example line. */
export function ChoiceCards<T extends string>({
  legend,
  description,
  options,
  values,
  onChange,
  disabled,
}: {
  legend: string;
  description?: string;
  options: (Option<T> & { example?: string })[];
  values: T[];
  onChange: (values: T[]) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="min-w-0 space-y-2" disabled={disabled}>
      <legend className="text-sm font-medium">{legend}</legend>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const checked = values.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                "relative flex cursor-pointer flex-col gap-1 rounded-xl border border-border bg-white/[0.02] p-3 pr-9 transition-colors hover:border-border-strong motion-reduce:transition-none",
                "has-[:checked]:border-brand-violet has-[:checked]:bg-brand-violet/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
              )}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() =>
                  onChange(
                    checked
                      ? values.filter((value) => value !== option.value)
                      : [...values, option.value],
                  )
                }
                className="sr-only"
              />
              <span
                aria-hidden
                className={cn(
                  "absolute top-3 right-3 grid size-4 place-items-center rounded border",
                  checked
                    ? "border-brand-violet bg-brand-violet text-white"
                    : "border-border-strong",
                )}
              >
                {checked && <CheckIcon className="size-3" />}
              </span>
              <span className="text-sm font-medium">{option.label}</span>
              {option.hint && <span className="text-xs text-muted-foreground">{option.hint}</span>}
              {option.example && (
                <span className="text-xs text-muted-foreground italic">“{option.example}”</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
