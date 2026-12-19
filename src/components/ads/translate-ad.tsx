"use client";

import { LanguagesIcon, LoaderCircleIcon, SparklesIcon } from "lucide-react";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { appHref } from "@config/app";
import { scriptLimits, type ScriptDuration, type ScriptLanguageId } from "@config/scripts";
import {
  makeTranslation,
  translateScript,
  type MakeTranslationResult,
} from "@/app/(dashboard)/app/ads/[adId]/actions";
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
import { Textarea } from "@/components/ui/textarea";
import { scriptTiming } from "@/lib/script-timing";

// "Translate" on a finished version (/app/ads/<id>): pick a language and a voice → the text
// model translates the script (free) → edit it → make the translated version (the lip-sync
// price). The new version keeps the presenter, B-roll and settings; its presenter clips are
// re-voiced (lip-synced) to the new voice-over.

export type TranslationLanguage = {
  id: ScriptLanguageId;
  /** The database's ad_language ("hindi"). */
  adLanguage: string;
  name: string;
  voices: { id: string; name: string; gender: string | null }[];
};

export type TranslationOptions = {
  /** Credits per translation (the lip-sync model's price, from the models table). */
  price: number;
  languages: TranslationLanguage[];
  /** Names of languages coming later ("Tamil", …), shown but not selectable. */
  upcoming: string[];
  /** Translations the ad may still get. */
  left: number;
  /** The ad's length and voice speed, for the live timing. */
  duration: ScriptDuration;
  speed: number;
  /** Gender of the ad's voice: the new voice matches it when it can. */
  gender: string | null;
};

type Script = { hook: string; body: string; cta: string };

const parts = [
  { key: "hook", label: "Hook", max: scriptLimits.hookChars, rows: 2 },
  { key: "body", label: "Body", max: scriptLimits.bodyChars, rows: 6 },
  { key: "cta", label: "Call to action", max: scriptLimits.ctaChars, rows: 2 },
] as const;

export function TranslateAd({
  projectId,
  variantId,
  label,
  language,
  taken,
  options,
}: {
  projectId: string;
  variantId: string;
  /** "Main ad (hook 1)", shown in the dialog. */
  label: string;
  /** This version's language (ad_language). */
  language: string;
  /** Languages this version is already translated into (ad_language). */
  taken: string[];
  options: TranslationOptions;
}) {
  const id = useId();
  const choices = options.languages.filter(
    (item) => item.adLanguage !== language && !taken.includes(item.adLanguage),
  );
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<ScriptLanguageId | null>(null);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const [script, setScript] = useState<Script | null>(null);
  const [flagged, setFlagged] = useState<string[]>([]);
  const [problem, setProblem] = useState<Extract<MakeTranslationResult, { error: string }> | null>(
    null,
  );
  const [translating, startTranslating] = useTransition();
  const [saving, startSaving] = useTransition();

  const chosen = choices.find((item) => item.id === target) ?? null;
  const off =
    options.left <= 0
      ? "This ad has all the translations it can have."
      : choices.length === 0
        ? "This version is already in every language we have."
        : null;

  function pickLanguage(next: ScriptLanguageId) {
    const item = choices.find((choice) => choice.id === next);
    setTarget(next);
    // the same kind of voice as the original, if that language has one
    const voice =
      item?.voices.find((option) => option.gender === options.gender) ?? item?.voices[0];
    setVoiceId(voice?.id ?? null);
    setScript(null);
    setProblem(null);
  }

  function reset() {
    const first = choices[0];
    setScript(null);
    setFlagged([]);
    setProblem(null);
    if (first) pickLanguage(first.id);
    else {
      setTarget(null);
      setVoiceId(null);
    }
  }

  function translate() {
    if (!target) return;
    setProblem(null);
    startTranslating(async () => {
      const result = await translateScript(projectId, variantId, target);
      if ("error" in result) {
        setProblem({ error: result.error });
        return;
      }
      setScript({ hook: result.hook, body: result.body, cta: result.cta });
      setFlagged(
        result.moderation.allowed ? [] : result.moderation.reasons.map((reason) => reason.detail),
      );
    });
  }

  function save() {
    if (!target || !voiceId || !script) return;
    setProblem(null);
    startSaving(async () => {
      const done = await makeTranslation({
        projectId,
        variantId,
        language: target,
        voiceId,
        ...script,
      });
      if ("error" in done) {
        setProblem(done);
        return;
      }
      setOpen(false);
      toast.success(`${chosen?.name} version started. It appears below.`);
    });
  }

  const timing =
    script && target ? scriptTiming(script, target, options.duration, options.speed) : null;
  const empty = script ? parts.some((part) => !script[part.key].trim()) : true;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) reset();
      }}
    >
      <DialogTrigger
        render={<Button size="sm" variant="outline" disabled={off !== null} />}
        title={off ?? undefined}
      >
        <LanguagesIcon aria-hidden />
        Translate
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Translate {label}</DialogTitle>
          <DialogDescription>
            Same presenter, B-roll and style in another language: a new voice-over, the presenter
            lip-synced to it and new captions. {options.price} credits. It takes about 15 minutes.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p id={`${id}-language`} className="text-sm font-medium">
              Language
            </p>
            <Select
              items={[
                ...choices.map((item) => ({ value: item.id, label: item.name })),
                ...options.upcoming.map((name) => ({ value: name, label: `${name} (soon)` })),
              ]}
              value={target}
              onValueChange={(value) => value && pickLanguage(value as ScriptLanguageId)}
              disabled={translating || saving}
            >
              <SelectTrigger className="w-full" aria-labelledby={`${id}-language`}>
                <SelectValue placeholder="Pick a language" />
              </SelectTrigger>
              <SelectContent>
                {choices.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
                {options.upcoming.map((name) => (
                  <SelectItem key={name} value={name} disabled>
                    {name} (coming soon)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <p id={`${id}-voice`} className="text-sm font-medium">
              Voice
            </p>
            <Select
              items={(chosen?.voices ?? []).map((voice) => ({
                value: voice.id,
                label: voice.name,
              }))}
              value={voiceId}
              onValueChange={(value) => value && setVoiceId(value)}
              disabled={!chosen || chosen.voices.length === 0 || saving}
            >
              <SelectTrigger className="w-full" aria-labelledby={`${id}-voice`}>
                <SelectValue placeholder="No voice yet" />
              </SelectTrigger>
              <SelectContent>
                {(chosen?.voices ?? []).map((voice) => (
                  <SelectItem key={voice.id} value={voice.id}>
                    {voice.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {chosen && chosen.voices.length === 0 && (
          <p className="text-sm text-muted-foreground">
            There is no {chosen.name} voice yet, so this language can’t be made right now.
          </p>
        )}

        {!script ? (
          <Button
            variant="outline"
            onClick={translate}
            disabled={!target || !voiceId || translating}
          >
            {translating ? (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            ) : (
              <SparklesIcon aria-hidden />
            )}
            {translating ? "Translating…" : "Translate the script (free)"}
          </Button>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Check the translation and change anything you like. The hook should still grab
              attention in the first seconds.
            </p>
            {parts.map((part) => (
              <div key={part.key} className="space-y-1.5">
                <label htmlFor={`${id}-${part.key}`} className="text-sm font-medium">
                  {part.label}
                </label>
                <Textarea
                  id={`${id}-${part.key}`}
                  value={script[part.key]}
                  maxLength={part.max}
                  rows={part.rows}
                  disabled={saving}
                  onChange={(event) =>
                    setScript((current) =>
                      current ? { ...current, [part.key]: event.target.value } : current,
                    )
                  }
                />
              </div>
            ))}
            {timing && (
              <p
                aria-live="polite"
                className={timing.fits ? "text-xs text-muted-foreground" : "text-xs text-warning"}
              >
                About {Math.round(timing.total)} s to say ({options.duration}-second ad).
                {timing.warnings.length > 0 && ` ${timing.warnings.join(" ")}`}
              </p>
            )}
            {flagged.length > 0 && (
              <div role="alert" className="space-y-1 text-sm text-destructive">
                <p>This translation breaks our content rules. Edit these parts:</p>
                <ul className="list-disc pl-5">
                  {flagged.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={translate} disabled={translating || saving}>
              {translating && (
                <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
              )}
              Translate again
            </Button>
          </div>
        )}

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
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">{options.price} credits</span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={!script || empty || !voiceId || saving || translating}>
              {saving && (
                <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
              )}
              Make {chosen?.name ?? "translated"} version
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
