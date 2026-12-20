"use client";

import { CopyPlusIcon, LoaderCircleIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { moreVariations } from "@config/ad-style";
import { appHref } from "@config/app";
import { hookStyleById, hookStyles, type HookStyleId } from "@config/hooks";
import {
  makeVariations,
  writeHook,
  type MakeVariationsResult,
} from "@/app/(dashboard)/app/ads/[adId]/actions";
import { Badge } from "@/components/ui/badge";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { hookKey, unusedHooks, type VariationHook } from "@/lib/variations";

// "Make more variations" on /app/ads/<id>: tick hooks from the ad's script that aren't ads yet,
// or have the writer make a new one, then start them. Each new ad reuses the body, B-roll and
// settings already made, so it costs only the tier's extra-hook price.

type Choice = VariationHook & { checked: boolean; written: boolean };

const styleItems = hookStyles.map((style) => ({ value: style.id, label: style.name }));

export function MoreVariations({
  projectId,
  savedHooks,
  usedTexts,
  adCount,
  pricePerHook,
  defaultStyle,
  disabledReason,
}: {
  projectId: string;
  /** The hooks written for the ad's script (the wizard's step 2). */
  savedHooks: VariationHook[];
  /** Hook text of the ad's current ads (live). */
  usedTexts: (string | null)[];
  adCount: number;
  /** Credits per new hook (the tier's extra-hook price, from the models table). */
  pricePerHook: number;
  defaultStyle: HookStyleId;
  /** Why the button is off right now (e.g. the main ad isn't ready), or null. */
  disabledReason: string | null;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<Choice[]>([]);
  const [style, setStyle] = useState<HookStyleId>(defaultStyle);
  const [result, setResult] = useState<MakeVariationsResult | null>(null);
  const [writing, startWriting] = useTransition();
  const [saving, startSaving] = useTransition();

  const slots = Math.max(0, moreVariations.maxAds - adCount);
  const limit = Math.min(slots, moreVariations.maxPerOrder);
  const chosen = choices.filter((choice) => choice.checked);
  const full = chosen.length >= limit;
  const off = disabledReason ?? (slots === 0 ? "This ad has all the versions it can have." : null);
  const problem = result && "error" in result ? result : null;

  function reset() {
    setChoices(
      unusedHooks(savedHooks, usedTexts).map((hook) => ({
        ...hook,
        checked: false,
        written: false,
      })),
    );
    setResult(null);
  }

  function toggle(index: number) {
    setChoices((current) =>
      current.map((choice, at) =>
        at === index ? { ...choice, checked: !choice.checked } : choice,
      ),
    );
  }

  function write() {
    setResult(null);
    startWriting(async () => {
      const written = await writeHook(
        projectId,
        style,
        choices.map((choice) => choice.text),
      );
      if ("error" in written) {
        setResult({ error: written.error });
        return;
      }
      if (!written.moderation.allowed) {
        setResult({ error: "The new hook broke our content rules. Please write another." });
        return;
      }
      const taken = new Set(
        [...usedTexts, ...choices.map((c) => c.text)].map((t) => hookKey(t ?? "")),
      );
      if (taken.has(hookKey(written.text))) {
        setResult({ error: "The writer came back with a hook you already have. Try again." });
        return;
      }
      setChoices((current) => [
        ...current,
        { style, text: written.text, checked: !full, written: true },
      ]);
    });
  }

  function save() {
    setResult(null);
    startSaving(async () => {
      const done = await makeVariations(
        projectId,
        chosen.map((choice) => choice.text),
      );
      setResult(done);
      if ("ok" in done) {
        setOpen(false);
        toast.success(
          `${done.added} new variation${done.added === 1 ? "" : "s"} started. They appear below.`,
        );
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) reset();
      }}
    >
      <div className="space-y-1">
        <DialogTrigger
          render={<Button size="sm" disabled={off !== null} />}
          aria-describedby={off ? `${id}-off` : undefined}
        >
          <CopyPlusIcon aria-hidden />
          Make more variations
        </DialogTrigger>
        {off && (
          <p id={`${id}-off`} className="text-xs text-muted-foreground">
            {off}
          </p>
        )}
      </div>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Make more variations</DialogTitle>
          <DialogDescription>
            Same ad with a new first few seconds, to A/B test which hook works best. We reuse the
            body, B-roll and settings already made, so each new hook costs only {pricePerHook}{" "}
            credits. This ad can get {slots} more.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Hooks</legend>
          {choices.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Every hook of your script is already an ad. Write a new one below.
            </p>
          )}
          <ul className="space-y-2">
            {choices.map((choice, index) => (
              <li key={`${index}-${choice.text}`}>
                <label
                  className={cn(
                    "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none",
                    choice.checked ? "border-brand-violet bg-brand-violet/[0.07]" : "border-border",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={choice.checked}
                    disabled={!choice.checked && full}
                    onChange={() => toggle(index)}
                    className="mt-0.5 size-4 shrink-0 accent-brand-violet"
                  />
                  <span className="space-y-1">
                    <span className="flex flex-wrap gap-1.5">
                      <Badge variant="outline">{hookStyleById(choice.style).name}</Badge>
                      {choice.written && <Badge variant="new">New</Badge>}
                    </span>
                    <span className="block">“{choice.text}”</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <div className="space-y-2 rounded-xl border border-dashed border-border p-3">
          <p id={`${id}-style`} className="text-sm font-medium">
            Write a new hook
          </p>
          <div className="flex flex-wrap gap-2">
            <Select
              items={styleItems}
              value={style}
              onValueChange={(value) => value && setStyle(value as HookStyleId)}
            >
              <SelectTrigger className="min-w-48 flex-1" aria-labelledby={`${id}-style`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {styleItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={write} disabled={writing || saving}>
              {writing ? (
                <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
              ) : (
                <SparklesIcon aria-hidden />
              )}
              Write hook
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Writing a hook is free: you pay only for the variations you make.
          </p>
        </div>

        {problem && (
          <div role="alert" className="space-y-2 text-sm text-destructive">
            <p>{problem.error}</p>
            {problem.needsCredits && (
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={appHref("billing")} />}
              >
                Get credits
              </Button>
            )}
          </div>
        )}

        <DialogFooter className="items-center gap-3 sm:justify-between">
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {chosen.length} new ad{chosen.length === 1 ? "" : "s"} ·{" "}
            <span className="font-medium text-foreground">
              <AnimatedNumber value={chosen.length * pricePerHook} /> credits
            </span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving || chosen.length === 0}>
              {saving && (
                <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
              )}
              Make {chosen.length || ""} variation{chosen.length === 1 ? "" : "s"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
