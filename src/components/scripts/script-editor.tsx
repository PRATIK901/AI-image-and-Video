"use client";

import {
  CheckIcon,
  ClipboardCopyIcon,
  LoaderCircleIcon,
  RefreshCwIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { useId } from "react";
import { toast } from "sonner";
import { hookVariations } from "@config/ad-style";
import { hookStyleById } from "@config/hooks";
import { scriptLimits, type ScriptDuration, type ScriptLanguageId } from "@config/scripts";
import { ChoiceChips } from "@/components/dashboard/choice-chips";
import { FormSection } from "@/components/dashboard/form-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { DraftScript } from "@/lib/ad-draft";
import { scriptTiming, speakingSeconds } from "@/lib/script-timing";
import { cn } from "@/lib/utils";
import type { ModerationReason } from "@/server/llm";

// The script editor: the hook cards (tick 1–5 of them, edit, get a new one), the shared body and
// the CTA, with live character counts and spoken-time estimates against the ad length.
// The first ticked hook makes the main ad; the others become hook variations to A/B test.

/** Problems our content check found: in the script as a whole and per hook (by index). */
export type ScriptFlags = { script: ModerationReason[]; hooks: ModerationReason[][] };

/** `count` hooks to use: keeps the ticked ones (in order), then adds unticked ones from the top. */
function resize(selected: number[], total: number, count: number) {
  if (count <= selected.length) return selected.slice(0, count);
  const extra = Array.from({ length: total }, (_, index) => index).filter(
    (index) => !selected.includes(index),
  );
  return [...selected, ...extra].slice(0, count);
}

const categoryNames: Record<ModerationReason["category"], string> = {
  adult: "Adult content",
  hate: "Hate",
  violence: "Violence",
  real_person: "Real person",
  medical_claim: "Medical claim",
  income_claim: "Income claim",
  fake_testimonial: "Fake testimonial",
};

export function FlagList({ flags, className }: { flags: ModerationReason[]; className?: string }) {
  if (flags.length === 0) return null;
  return (
    <ul className={cn("space-y-1 text-sm text-warning", className)}>
      {flags.map((flag, index) => (
        <li key={index} className="flex gap-1.5">
          <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>
            <strong className="font-medium">{categoryNames[flag.category]}:</strong> {flag.detail}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** "62 / 220 characters · about 3.1 s". */
function Counter({
  id,
  text,
  max,
  language,
  speed,
  tooLong,
}: {
  id: string;
  text: string;
  max: number;
  language: ScriptLanguageId;
  speed: number;
  tooLong?: boolean;
}) {
  return (
    <p id={id} className={cn("text-xs", tooLong ? "text-warning" : "text-muted-foreground")}>
      {text.length} / {max} characters · about {speakingSeconds(text, language, speed)} s
    </p>
  );
}

export function ScriptEditor({
  script,
  flags,
  onChange,
  language,
  duration,
  speed,
  busyHook,
  onNewHook,
}: {
  script: DraftScript;
  flags: ScriptFlags;
  onChange: (script: DraftScript) => void;
  language: ScriptLanguageId;
  duration: ScriptDuration;
  /** Speed of the chosen voice (1 = normal): changes the time estimates. */
  speed: number;
  /** Index of the hook being rewritten, or null. */
  busyHook: number | null;
  onNewHook: (index: number) => void;
}) {
  const id = useId();
  const hook = script.hooks[script.selected[0] ?? 0];
  const maxHooks = Math.min(hookVariations.max, script.hooks.length);
  const timing = scriptTiming(
    { hook: hook?.text ?? "", body: script.body, cta: script.cta },
    language,
    duration,
    speed,
  );
  const fill = Math.min(100, (timing.total / duration) * 100);

  const setHook = (index: number, text: string) =>
    onChange({
      ...script,
      hooks: script.hooks.map((item, at) => (at === index ? { ...item, text } : item)),
    });

  async function copy() {
    const text = [hook?.text, script.body, script.cta].filter(Boolean).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Script copied.");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it yourself.");
    }
  }

  return (
    <div className="space-y-4">
      {flags.script.length > 0 && (
        <div
          role="alert"
          className="space-y-2 rounded-2xl border border-warning/40 bg-warning/10 p-4"
        >
          <p className="font-medium">Some lines may break our content rules</p>
          <p className="text-sm text-muted-foreground">
            We rewrote the script once, but these problems are still there. Edit them, or write the
            script again.
          </p>
          <FlagList flags={flags.script} />
        </div>
      )}

      <FormSection
        as="fieldset"
        title="Hooks"
        description="The first seconds of the ad. Every hook works with the same body: tick more than one to get hook variations to A/B test (each extra one costs a little)."
      >
        <ChoiceChips
          legend="How many hook variations?"
          name={`${id}-count`}
          options={Array.from({ length: maxHooks }, (_, index) => ({
            value: index + 1,
            label: String(index + 1),
          }))}
          value={Math.max(1, script.selected.length)}
          onChange={(count) =>
            onChange({ ...script, selected: resize(script.selected, script.hooks.length, count) })
          }
        />
        <ul className="space-y-3">
          {script.hooks.map((item, index) => {
            const seconds = speakingSeconds(item.text, language, speed);
            const position = script.selected.indexOf(index);
            const selected = position !== -1;
            const full = script.selected.length >= maxHooks;
            const busy = busyHook === index;
            const textId = `${id}-hook-${index}`;
            const toggle = () =>
              onChange({
                ...script,
                selected: selected
                  ? script.selected.filter((at) => at !== index)
                  : [...script.selected, index],
              });
            return (
              <li
                key={index}
                className={cn(
                  "space-y-2 rounded-xl border p-3 transition-colors motion-reduce:transition-none",
                  selected ? "border-brand-violet bg-brand-violet/[0.07]" : "border-border",
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 rounded-md text-sm font-medium has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
                    <input
                      type="checkbox"
                      checked={selected}
                      // keep at least one hook, and at most the limit
                      disabled={selected ? script.selected.length === 1 : full}
                      onChange={toggle}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-4 place-items-center rounded border",
                        selected
                          ? "border-brand-violet bg-brand-violet text-white"
                          : "border-border-strong",
                      )}
                    >
                      {selected && <CheckIcon className="size-3" />}
                    </span>
                    Hook {index + 1}
                    <span className="sr-only">, use this hook</span>
                    <Badge variant="outline">{hookStyleById(item.style).name}</Badge>
                    {position === 0 && <Badge variant="new">Main ad</Badge>}
                    {position > 0 && <Badge variant="secondary">Variation {position + 1}</Badge>}
                  </label>
                  <div className="flex items-center gap-1">
                    {position > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          onChange({
                            ...script,
                            selected: [index, ...script.selected.filter((at) => at !== index)],
                          })
                        }
                      >
                        Make main
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={busyHook !== null}
                      onClick={() => onNewHook(index)}
                      aria-label={`Write a new hook ${index + 1}`}
                    >
                      {busy ? (
                        <LoaderCircleIcon
                          aria-hidden
                          className="animate-spin motion-reduce:animate-none"
                        />
                      ) : (
                        <RefreshCwIcon aria-hidden />
                      )}
                      New hook
                    </Button>
                  </div>
                </div>
                <label htmlFor={textId} className="sr-only">
                  Hook {index + 1} text
                </label>
                <Textarea
                  id={textId}
                  value={item.text}
                  rows={2}
                  maxLength={scriptLimits.hookChars}
                  disabled={busy}
                  onChange={(event) => setHook(index, event.target.value)}
                  aria-describedby={`${textId}-count`}
                />
                <Counter
                  id={`${textId}-count`}
                  text={item.text}
                  max={scriptLimits.hookChars}
                  language={language}
                  speed={speed}
                  tooLong={seconds > scriptLimits.hookSeconds}
                />
                <FlagList flags={flags.hooks[index] ?? []} />
              </li>
            );
          })}
        </ul>
      </FormSection>

      <FormSection title="Body" description="Said after every hook you pick.">
        <label htmlFor={`${id}-body`} className="sr-only">
          Body
        </label>
        <Textarea
          id={`${id}-body`}
          value={script.body}
          rows={6}
          maxLength={scriptLimits.bodyChars}
          onChange={(event) => onChange({ ...script, body: event.target.value })}
          aria-describedby={`${id}-body-count`}
        />
        <Counter
          id={`${id}-body-count`}
          text={script.body}
          max={scriptLimits.bodyChars}
          language={language}
          speed={speed}
        />
      </FormSection>

      <FormSection title="Call to action" description="The last line, before the end card.">
        <label htmlFor={`${id}-cta`} className="sr-only">
          Call to action
        </label>
        <Input
          id={`${id}-cta`}
          value={script.cta}
          maxLength={scriptLimits.ctaChars}
          onChange={(event) => onChange({ ...script, cta: event.target.value })}
          aria-describedby={`${id}-cta-count`}
        />
        <Counter
          id={`${id}-cta-count`}
          text={script.cta}
          max={scriptLimits.ctaChars}
          language={language}
          speed={speed}
        />
      </FormSection>

      {/* On phones outside the bar below, which would cover too much of the small screen. */}
      <Button type="button" variant="outline" onClick={copy} className="w-full sm:hidden">
        <ClipboardCopyIcon aria-hidden />
        Copy script
      </Button>

      {/* Length check for the main hook, always in view (above the wizard's Back / Next bar). */}
      <div className="sticky bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-20 space-y-2 rounded-2xl border border-border-strong bg-background/85 p-3 backdrop-blur-xl max-sm:py-2 lg:bottom-24">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" aria-live="polite" className="text-sm">
            <span className={cn("font-medium", !timing.fits && "text-warning")}>
              About {timing.total} s of {duration} s
            </span>{" "}
            <span className="text-muted-foreground max-sm:sr-only">
              (hook {timing.hook} s + body {timing.body} s + CTA {timing.cta} s)
            </span>
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={copy}
            className="max-sm:hidden"
          >
            <ClipboardCopyIcon aria-hidden />
            Copy script
          </Button>
        </div>
        <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={cn("h-full rounded-full", timing.fits ? "bg-brand-gradient" : "bg-warning")}
            style={{ width: `${fill}%` }}
          />
        </div>
        {timing.warnings.length > 0 && (
          <ul className="space-y-1 text-sm text-warning">
            {timing.warnings.map((warning) => (
              <li key={warning} className="flex gap-1.5">
                <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                {warning}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
