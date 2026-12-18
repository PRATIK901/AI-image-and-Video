"use client";

import { LoaderCircleIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { productHref } from "@config/app";
import { tones, type ToneId } from "@config/brand-kit";
import { defaultHookStyles, hookStyles, type HookStyleId } from "@config/hooks";
import {
  languageById,
  scriptDurations,
  scriptLanguages,
  scriptLimits,
  type ScriptDuration,
  type ScriptLanguageId,
} from "@config/scripts";
import { festivalTemplates } from "@config/templates";
import { voiceSpeed } from "@config/voices";
import { writeNewHook, writeScripts } from "@/app/(dashboard)/app/create/actions";
import { FieldError, FormSection, nativeSelectClass } from "@/components/dashboard/form-parts";
import { ChoiceCards, ChoiceChips } from "@/components/dashboard/choice-chips";
import { ScriptEditor, type EditableScript } from "@/components/scripts/script-editor";
import { Button } from "@/components/ui/button";
import { VoicePicker, type PickerVoice, type VoiceChoice } from "@/components/voices/voice-picker";
import { Input } from "@/components/ui/input";
import { scriptRequestSchema, type ScriptRequestInput } from "@/lib/validation/script";
import type { GeneratedScript } from "@/server/scripts";

// Script studio on /app/create: pick a product and settings → "Write scripts" → edit the result.
// Scripts live in this page for now (copy them out); the ad studio will save them with the ad.

export type StudioProduct = { id: string; name: string; hasNotes: boolean };
export type StudioBrandKit = { id: string; name: string; isDefault: boolean; tone: ToneId };

type Settings = {
  productId: string;
  brandKitId: string;
  language: ScriptLanguageId;
  tone: ToneId;
  duration: ScriptDuration;
  hookStyles: HookStyleId[];
  offer: string;
  festival: string;
};

let keyCounter = 0;
const newKey = () => `hook-${++keyCounter}`;

function toEditable(script: GeneratedScript): EditableScript {
  return {
    hooks: script.hooks.map((hook) => ({ key: newKey(), ...hook, flags: [] })),
    selected: 0,
    body: script.body,
    cta: script.cta,
    flags: script.moderation.reasons,
  };
}

export function ScriptStudio({
  products,
  brandKits,
  voices,
  initialProductId,
  initialFestival,
}: {
  products: StudioProduct[];
  brandKits: StudioBrandKit[];
  voices: PickerVoice[];
  initialProductId: string | null;
  initialFestival: string | null;
}) {
  const id = useId();
  const defaultKit = brandKits.find((kit) => kit.isDefault) ?? brandKits[0];
  const [settings, setSettings] = useState<Settings>({
    productId: initialProductId ?? products[0]?.id ?? "",
    brandKitId: defaultKit?.id ?? "",
    language: "en",
    tone: defaultKit?.tone ?? "fun",
    duration: 20,
    hookStyles: initialFestival ? ["festival-offer", ...defaultHookStyles] : defaultHookStyles,
    offer: "",
    festival: initialFestival ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [script, setScript] = useState<EditableScript | null>(null);
  // The settings the current script was written with ("New hook" uses them too).
  const [writtenWith, setWrittenWith] = useState<ScriptRequestInput & Settings>();
  const [writing, startWriting] = useTransition();
  const [busyHook, setBusyHook] = useState<number | null>(null);
  const [voice, setVoice] = useState<VoiceChoice>({ voiceId: null, speed: voiceSpeed.default });

  // Scripts aren't saved yet: warn before leaving the page with one.
  useEffect(() => {
    if (!script) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [script]);

  const set = <K extends keyof Settings>(field: K, value: Settings[K]) => {
    setSettings((current) => ({ ...current, [field]: value }));
    setError(null);
  };

  const product = products.find((item) => item.id === settings.productId);
  const usesOffer = settings.hookStyles.some(
    (style) => style === "offer-urgency" || style === "festival-offer",
  );
  const usesFestival = settings.hookStyles.includes("festival-offer");
  const request = (): ScriptRequestInput & Settings => ({
    ...settings,
    offer: usesOffer ? settings.offer : "",
    festival: usesFestival ? settings.festival : "",
  });

  function write(event: React.FormEvent) {
    event.preventDefault();
    const parsed = scriptRequestSchema.safeParse(request());
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }
    const input = request();
    startWriting(async () => {
      const result = await writeScripts(input);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setScript(toEditable(result.script));
      setWrittenWith(input);
      if (result.script.regenerated && result.script.moderation.allowed) {
        toast.info("We rewrote one draft to keep it within our content rules.");
      }
    });
  }

  async function newHook(index: number) {
    if (!script || !writtenWith) return;
    setBusyHook(index);
    try {
      const result = await writeNewHook({
        ...writtenWith,
        style: script.hooks[index].style,
        hooks: script.hooks.map((hook) => hook.text),
        body: script.body,
        cta: script.cta,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setScript(
        (current) =>
          current && {
            ...current,
            hooks: current.hooks.map((hook, at) =>
              at === index
                ? { ...hook, key: newKey(), text: result.text, flags: result.moderation.reasons }
                : hook,
            ),
          },
      );
    } finally {
      setBusyHook(null);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={write} noValidate className="space-y-4">
        <FormSection title="What the ad is about">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={`${id}-product`} className="text-sm font-medium">
                Product
              </label>
              <select
                id={`${id}-product`}
                value={settings.productId}
                onChange={(event) => set("productId", event.target.value)}
                className={nativeSelectClass}
              >
                {products.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              {product && !product.hasNotes && (
                <p className="text-sm text-muted-foreground">
                  Tip: add key benefits and pain points on the{" "}
                  <Link href={productHref(product.id)} className="underline underline-offset-3">
                    product page
                  </Link>{" "}
                  for sharper scripts.
                </p>
              )}
            </div>
            {brandKits.length > 1 && (
              <div className="space-y-1.5">
                <label htmlFor={`${id}-kit`} className="text-sm font-medium">
                  Brand kit
                </label>
                <select
                  id={`${id}-kit`}
                  value={settings.brandKitId}
                  onChange={(event) => {
                    const kit = brandKits.find((item) => item.id === event.target.value);
                    setSettings((current) => ({
                      ...current,
                      brandKitId: event.target.value,
                      tone: kit?.tone ?? current.tone,
                    }));
                  }}
                  className={nativeSelectClass}
                >
                  {brandKits.map((kit) => (
                    <option key={kit.id} value={kit.id}>
                      {kit.name}
                      {kit.isDefault ? " (default)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </FormSection>

        <FormSection title="Language, tone and length">
          <ChoiceChips
            legend="Language"
            name={`${id}-language`}
            options={scriptLanguages.map((language) => ({
              value: language.id,
              label: language.name,
            }))}
            value={settings.language}
            onChange={(value) => set("language", value)}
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
                    {festivalTemplates.map((template) => (
                      <option key={template.id} value={template.name}>
                        {template.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </FormSection>

        <FieldError id={`${id}-error`} message={error ?? undefined} />
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={writing}>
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

      {script && writtenWith && (
        <section aria-labelledby={`${id}-script`} className="space-y-3">
          <h2 id={`${id}-script`} className="font-heading text-xl font-semibold">
            Your script
          </h2>
          <p className="text-sm text-muted-foreground">
            Not saved yet: it stays on this page. Use <strong>Copy script</strong> to keep it.
          </p>
          <ScriptEditor
            script={script}
            onChange={setScript}
            language={writtenWith.language}
            duration={writtenWith.duration}
            speed={voice.speed}
            busyHook={busyHook}
            onNewHook={newHook}
          />
          <FormSection
            title="Voice"
            description="Who says the script. The speed also changes the time estimate above."
          >
            <VoicePicker
              voices={voices}
              value={voice}
              onChange={setVoice}
              defaultLanguage={languageById(writtenWith.language).adLanguage}
            />
          </FormSection>
        </section>
      )}
    </div>
  );
}
