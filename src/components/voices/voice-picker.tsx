"use client";

import { CheckIcon, MicIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import {
  voiceGenders,
  voiceLanguages,
  voiceSpeed,
  voiceStyles,
  clampSpeed,
  type VoiceGender,
  type VoiceLanguage,
} from "@config/voices";
import { labelOf } from "@config/labels";
import { ChoiceChips } from "@/components/dashboard/choice-chips";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

// Voice picker: filter by language / gender, play a voice's sample, pick it, and set the speed
// (0.9–1.15×). The sample is sped up in the browser for the preview; the real voice-over is
// made at the chosen speed by src/server/tts.ts. With `language` only that language's voices
// are shown (create-ad wizard: the voice must speak the ad's language).

export type PickerVoice = {
  id: string;
  name: string;
  language: string;
  gender: string | null;
  accent: string | null;
  style: string | null;
  sampleUrl: string | null;
  sampleText: string | null;
};

export type VoiceChoice = { voiceId: string | null; speed: number };

export function VoicePicker({
  voices,
  value,
  onChange,
  defaultLanguage,
  language: lockedLanguage,
}: {
  voices: PickerVoice[];
  value: VoiceChoice;
  onChange: (value: VoiceChoice) => void;
  /** Language shown first (e.g. the script's). */
  defaultLanguage?: VoiceLanguage;
  /** Show only this language's voices (no language filter). */
  language?: VoiceLanguage;
}) {
  const id = useId();
  const [language, setLanguage] = useState<VoiceLanguage | "all">(defaultLanguage ?? "all");
  const [gender, setGender] = useState<VoiceGender | "all">("all");
  const [playing, setPlaying] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  // The speed changes the sample that is playing right away.
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = value.speed;
  }, [value.speed]);
  // Stop the sample when the picker goes away.
  useEffect(() => () => audio.current?.pause(), []);

  const shownLanguage = lockedLanguage ?? language;
  const shown = voices.filter(
    (voice) =>
      (shownLanguage === "all" || voice.language === shownLanguage) &&
      (gender === "all" || voice.gender === gender),
  );

  function toggle(voice: PickerVoice) {
    audio.current?.pause();
    if (playing === voice.id || !voice.sampleUrl) {
      setPlaying(null);
      return;
    }
    const clip = new Audio(voice.sampleUrl);
    clip.playbackRate = value.speed; // keeps the pitch (browser default)
    clip.onended = () => setPlaying(null);
    audio.current = clip;
    setPlaying(voice.id);
    clip.play().catch(() => setPlaying(null));
  }

  if (voices.length === 0) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <MicIcon aria-hidden className="size-4" />
        Voices are on their way: the library is still being recorded.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {!lockedLanguage && (
          <ChoiceChips
            legend="Language"
            name={`${id}-language`}
            options={[
              { value: "all" as const, label: "All" },
              ...voiceLanguages.map((item) => ({ value: item.id, label: item.label })),
            ]}
            value={language}
            onChange={setLanguage}
          />
        )}
        <ChoiceChips
          legend="Voice"
          name={`${id}-gender`}
          options={[
            { value: "all" as const, label: "All" },
            ...voiceGenders.map((item) => ({ value: item.id, label: item.label })),
          ]}
          value={gender}
          onChange={setGender}
        />
      </div>

      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No voices match. Try another language or voice.
        </p>
      ) : (
        <fieldset className="min-w-0">
          <legend className="sr-only">Pick a voice</legend>
          <ul className="grid gap-2 sm:grid-cols-2">
            {shown.map((voice) => {
              const selected = value.voiceId === voice.id;
              const isPlaying = playing === voice.id;
              return (
                <li
                  key={voice.id}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border p-2 pl-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none",
                    selected
                      ? "border-brand-violet bg-brand-violet/10"
                      : "border-border hover:border-border-strong",
                  )}
                >
                  <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name={`${id}-voice`}
                      checked={selected}
                      onChange={() => onChange({ ...value, voiceId: voice.id })}
                      className="sr-only"
                    />
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-4 shrink-0 place-items-center rounded-full border",
                        selected
                          ? "border-brand-violet bg-brand-violet text-white"
                          : "border-border-strong",
                      )}
                    >
                      {selected && <CheckIcon className="size-3" />}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{voice.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {[
                          voice.accent,
                          labelOf(voiceStyles, voice.style),
                          labelOf(voiceGenders, voice.gender),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => toggle(voice)}
                    disabled={!voice.sampleUrl}
                    aria-label={`${isPlaying ? "Stop" : "Play"} ${voice.name} (${voice.accent ?? voice.language}) sample`}
                    title={voice.sampleText ?? undefined}
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-40 motion-reduce:transition-none touch:size-11"
                  >
                    {isPlaying ? (
                      <PauseIcon aria-hidden className="size-4" />
                    ) : (
                      <PlayIcon aria-hidden className="size-4" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </fieldset>
      )}

      <div className="space-y-2">
        <div className="flex items-end justify-between gap-4">
          <span id={`${id}-speed`} className="text-sm font-medium">
            Speed
          </span>
          <span className="font-heading text-lg font-semibold tabular-nums">
            {value.speed.toFixed(2)}×
          </span>
        </div>
        <Slider
          value={[value.speed]}
          min={voiceSpeed.min}
          max={voiceSpeed.max}
          step={voiceSpeed.step}
          thumbLabel="Voice speed"
          onValueChange={(next) =>
            onChange({ ...value, speed: clampSpeed(Array.isArray(next) ? (next[0] ?? 1) : next) })
          }
        />
        <div aria-hidden className="flex justify-between text-xs text-muted-foreground">
          <span>{voiceSpeed.min}× slower</span>
          <span>{voiceSpeed.max}× faster</span>
        </div>
        <p className="text-xs text-muted-foreground">
          The sample plays at this speed so you can hear it; the voice-over is made at this speed
          too.
        </p>
      </div>
    </div>
  );
}
