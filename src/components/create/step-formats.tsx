"use client";

import { CheckIcon } from "lucide-react";
import { adFormats } from "@config/ad-style";
import type { StepProps } from "@/components/create/wizard-types";
import { cn } from "@/lib/utils";

// Step 6: the video shapes to export. 9:16 is on by default; at least one stays on.
// Extra shapes don't cost credits (the render worker crops the same ad).

export function StepFormats({ draft, change }: StepProps) {
  const toggle = (format: (typeof adFormats)[number]["id"]) =>
    change((current) => ({
      formats: current.formats.includes(format)
        ? current.formats.filter((item) => item !== format)
        : adFormats
            .map((item) => item.id)
            .filter((id) => id === format || current.formats.includes(id)),
    }));

  return (
    <fieldset className="min-w-0 space-y-3">
      <legend className="text-sm text-muted-foreground">
        Pick every shape you need: same ad, no extra credits.
      </legend>
      <div className="grid gap-3 sm:grid-cols-3">
        {adFormats.map((format) => {
          const selected = draft.formats.includes(format.id);
          const last = selected && draft.formats.length === 1;
          return (
            <label
              key={format.id}
              className={cn(
                "flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none sm:flex-col sm:text-center",
                selected
                  ? "border-brand-violet bg-brand-violet/[0.07]"
                  : "border-border hover:border-border-strong",
                last && "cursor-default",
              )}
            >
              <input
                type="checkbox"
                checked={selected}
                // keep at least one shape
                disabled={last}
                onChange={() => toggle(format.id)}
                className="sr-only"
              />
              <div className="grid h-24 w-20 shrink-0 place-items-center sm:h-32 sm:w-full">
                <div
                  aria-hidden
                  style={{ aspectRatio: format.ratio }}
                  className={cn(
                    "relative grid max-h-full max-w-full place-items-center rounded-lg border-2",
                    format.id === "9:16" ? "h-full" : format.id === "4:5" ? "h-[85%]" : "h-[70%]",
                    selected ? "border-brand-violet bg-brand-violet/15" : "border-border-strong",
                  )}
                >
                  {selected && <CheckIcon className="size-5 text-brand-violet" />}
                </div>
              </div>
              <div className="space-y-0.5">
                <p className="font-medium">{format.label}</p>
                <p className="text-sm text-muted-foreground">{format.hint}</p>
              </div>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
