"use client";

import { LoaderCircleIcon, SparklesIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { tones } from "@config/brand-kit";
import { hookStyles } from "@config/hooks";
import { languageById, scriptDurations, scriptLanguages, scriptLimits } from "@config/scripts";
import { adTemplates } from "@config/templates";
import { writeNewHook, writeScripts } from "@/app/(dashboard)/app/create/actions";
import type { StepProps } from "@/components/create/wizard-types";
import { ChoiceCards, ChoiceChips } from "@/components/dashboard/choice-chips";
import { FieldError, FormSection, nativeSelectClass } from "@/components/dashboard/form-parts";
import { ScriptEditor, type ScriptFlags } from "@/components/scripts/script-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ScriptSettings } from "@/lib/ad-draft";
import { scriptRequestSchema, type ScriptRequestInput } from "@/lib/validation/script";

// Step 2: the script engine (src/server/scripts.ts) writes 5 hooks + body + CTA for the
// product; the user edits them and ticks 1–5 hooks (main ad + hook variations).

export function StepScript({
  draft,
  change,
  flags,
  onFlags,
}: StepProps & { flags: ScriptFlags; onFlags: (flags: ScriptFlags) => void }) {
  const id = useId();
  const settings = draft.scriptSettings;
  const [error, setError] = useState<string | null>(null);
  const [writing, startWriting] = useTransition();
  const [busyHook, setBusyHook] = useState<number | null>(null);

  const set = <K extends keyof ScriptSettings>(field: K, value: ScriptSettings[K]) => {
    change((current) => ({ scriptSettings: { ...current.scriptSettings, [field]: value } }));
    setError(null);
  };

  const usesOffer = settings.hookStyles.some(
    (style) => style === "offer-urgency" || style === "festival-offer",
  );
  const usesFestival = settings.hookStyles.includes("festival-offer");
  const request = (): ScriptRequestInput => ({
    productId: draft.productId ?? "",
    brandKitId: draft.brandKitId,
    language: draft.language,
    tone: settings.tone,
    duration: settings.duration,
    hookStyles: settings.hookStyles,
    offer: usesOffer ? settings.offer : "",
    festival: usesFestival ? settings.festival : "",
  });

  function write(event: React.FormEvent) {
    event.preventDefault();
    const input = request();
    const parsed = scriptRequestSchema.safeParse(input);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    startWriting(async () => {
      const result = await writeScripts(input);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      const { hooks, body, cta, moderation, regenerated } = result.script;
      change({
        script: {
          language: draft.language,
          hooks: hooks.map((hook) => ({ style: hook.style, text: hook.text })),
          selected: [0],
          body,
          cta,
        },
      });
      onFlags({ script: moderation.reasons, hooks: [] });
      if (regenerated && moderation.allowed) {
        toast.info("We rewrote one draft to keep it within our content rules.");
      } else {
        toast.success(`${hooks.length} hooks and a script are ready. Edit anything you like.`);
      }
    });
  }

  async function newHook(index: number) {
    const script = draft.script;
    if (!script) return;
    setBusyHook(index);
    try {
      const result = await writeNewHook({
        ...request(),
        language: script.language,
        style: script.hooks[index].style,
        hooks: script.hooks.map((hook) => hook.text),
        body: script.body,
        cta: script.cta,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      change((current) =>
        current.script
          ? {
              script: {
                ...current.script,
                hooks: current.script.hooks.map((hook, at) =>
                  at === index ? { ...hook, text: result.text } : hook,
                ),
              },
            }
          : {},
      );
      const hookFlags = [...flags.hooks];
      hookFlags[index] = result.moderation.reasons;
      onFlags({ ...flags, hooks: hookFlags });
      toast.success(`Hook ${index + 1} rewritten.`);
    } finally {
      setBusyHook(null);
    }
  }

  const script = draft.script;
  const otherLanguage = script && script.language !== draft.language;

  return (
    <div className="space-y-5">
      <form onSubmit={write} noValidate className="space-y-4">
        <FormSection title="Language, tone and length">
          <ChoiceChips
            legend="Language"
            name={`${id}-language`}
            options={scriptLanguages.map((language) => ({
              value: language.id,
              label: language.name,
            }))}
            value={draft.language}
            onChange={(language) => change({ language })}
          />
          <ChoiceChips
            legend="Tone"
            name={`${id}-tone`}
            options={tones.map((tone) => ({
              value: tone.id,
              label: tone.name,
              hint: tone.description,
            }))}
            value={settings.tone}
            onChange={(value) => set("tone", value)}
          />
          <ChoiceChips
            legend="Ad length"
            name={`${id}-duration`}
            options={scriptDurations.map((seconds) => ({ value: seconds, label: `${seconds} s` }))}
            value={settings.duration}
            onChange={(value) => set("duration", value)}
          />
        </FormSection>

        <FormSection title="Hook styles">
          <ChoiceCards
            legend="Pick one or more"
            description={`We write ${scriptLimits.hooks} hooks, taking your styles in turn.`}
            options={hookStyles.map((style) => ({
              value: style.id,
              label: style.name,
              hint: style.description,
              example: style.example,
            }))}
            values={settings.hookStyles}
            onChange={(values) => set("hookStyles", values)}
          />
          {(usesOffer || usesFestival) && (
            <div className="grid gap-4 sm:grid-cols-2">
              {usesOffer && (
                <div className="space-y-1.5">
                  <label htmlFor={`${id}-offer`} className="text-sm font-medium">
                    Your offer <span className="font-normal text-muted-foreground">(optional)</span>
                  </label>
                  <Input
                    id={`${id}-offer`}
                    value={settings.offer}
                    maxLength={scriptLimits.offerChars}
                    placeholder="Flat 20% off till Sunday"
                    autoComplete="off"
                    onChange={(event) => set("offer", event.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Only a real offer. We never make up discounts or deadlines.
                  </p>
                </div>
              )}
              {usesFestival && (
                <div className="space-y-1.5">
                  <label htmlFor={`${id}-festival`} className="text-sm font-medium">
                    Festival or season
                  </label>
                  <select
                    id={`${id}-festival`}
                    value={settings.festival}
                    onChange={(event) => set("festival", event.target.value)}
                    className={nativeSelectClass}
                  >
                    <option value="">Any festive season</option>
                    {[...new Set(adTemplates.map((template) => template.festival))]
                      .filter(Boolean)
                      .map((festival) => (
                        <option key={festival} value={festival}>
                          {festival}
                        </option>
                      ))}
                    {settings.festival &&
                      !adTemplates.some((template) => template.festival === settings.festival) && (
                        <option value={settings.festival}>{settings.festival}</option>
                      )}
                  </select>
                </div>
              )}
            </div>
          )}
        </FormSection>

        <FieldError id={`${id}-error`} message={error ?? undefined} />
        <Button
          type="submit"
          size="lg"
          variant={script && !otherLanguage ? "outline" : "default"}
          className="w-full sm:w-auto"
          disabled={writing || !draft.productId}
        >
          {writing ? (
            <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
          ) : (
            <SparklesIcon aria-hidden />
          )}
          {writing ? "Writing…" : script ? "Write new scripts" : "Write scripts"}
        </Button>
        <p role="status" aria-live="polite" className="text-sm text-muted-foreground">
          {writing && "Writing 5 hooks, the body and the call to action. This takes a few seconds."}
        </p>
      </form>

      {script && (
        <section aria-labelledby={`${id}-script`} className="space-y-3">
          <h3 id={`${id}-script`} className="font-heading text-lg font-semibold">
            Your script
          </h3>
          {otherLanguage && (
            <p role="alert" className="text-sm text-warning">
              This script is in {languageById(script.language).name}. Write it again in{" "}
              {languageById(draft.language).name}, or switch the language back.
            </p>
          )}
          <ScriptEditor
            script={script}
            flags={flags}
            onChange={(next) => change({ script: next })}
            language={script.language}
            duration={settings.duration}
            speed={draft.speed}
            busyHook={busyHook}
            onNewHook={newHook}
          />
        </section>
      )}
    </div>
  );
}
