"use client";

import { CheckIcon, LockIcon, PauseIcon, PlayIcon } from "lucide-react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { captionStyles, musicMoods, type CaptionStyleId } from "@config/ad-style";
import { appHref } from "@config/app";
import { CTA_MAX_LENGTH } from "@config/brand-kit";
import { freeTrial } from "@config/pricing";
import type { StepProps } from "@/components/create/wizard-types";
import { ChoiceChips } from "@/components/dashboard/choice-chips";
import { FormSection, nativeSelectClass } from "@/components/dashboard/form-parts";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// Step 5: quality tier (with example videos and credit prices), B-roll, captions, music,
// brand kit and end card. On free-trial credits only Standard can be picked (watermarked).

export function StepStyle({ draft, change, data }: StepProps) {
  const id = useId();
  const reduceMotion = useReducedMotion();
  // Example videos play muted while on screen, can be paused, and stay still for reduced motion.
  const [paused, setPaused] = useState(false);

  return (
    <div className="space-y-5">
      <FormSection
        as="fieldset"
        title="Quality"
        description="How lifelike the presenter looks. Every tier gets the same script, voice and edit."
      >
        {data.trialOnly && <TrialNote />}
        {!reduceMotion && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
            {paused ? "Play examples" : "Pause examples"}
          </Button>
        )}
        <div className="grid gap-3 md:grid-cols-3">
          {data.tiers.map((tier) => {
            const locked = data.trialOnly && tier.id !== "standard";
            const selected = draft.tier === tier.id;
            return (
              <label
                key={tier.id}
                className={cn(
                  "relative flex gap-3 rounded-2xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none md:flex-col",
                  selected ? "border-brand-violet bg-brand-violet/[0.07]" : "border-border",
                  locked
                    ? "cursor-not-allowed opacity-60"
                    : "cursor-pointer hover:border-border-strong",
                )}
              >
                <input
                  type="radio"
                  name={`${id}-tier`}
                  checked={selected}
                  disabled={locked}
                  onChange={() => change({ tier: tier.id })}
                  className="sr-only"
                />
                <div className="relative aspect-[9/16] w-24 shrink-0 overflow-hidden rounded-xl bg-surface-elevated md:max-h-72 md:w-full">
                  {tier.example && (
                    <LazyVideo
                      src={tier.example.video}
                      poster={tier.example.poster}
                      playing={!reduceMotion && !paused}
                      className="absolute inset-0 size-full object-cover"
                    />
                  )}
                  <span className="absolute top-2 left-2 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white uppercase">
                    Example
                  </span>
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading text-lg font-semibold">{tier.label}</span>
                    {tier.badge && <Badge variant="secondary">{tier.badge}</Badge>}
                    {selected && <CheckIcon aria-hidden className="size-4 text-brand-violet" />}
                  </div>
                  {tier.description && (
                    <p className="text-sm text-muted-foreground">{tier.description}</p>
                  )}
                  <p className="text-sm">
                    <span className="font-semibold">{data.prices.ad[tier.id]} credits</span>{" "}
                    <span className="text-muted-foreground">
                      per ad · +{data.prices.hook[tier.id]} per extra hook
                    </span>
                  </p>
                  {locked && (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <LockIcon aria-hidden className="size-3.5" />
                      Paid plans only
                    </p>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      </FormSection>

      <FormSection title="Video">
        <ToggleRow
          title="B-roll"
          description="Short AI clips of the product between the presenter's lines."
          checked={draft.broll}
          onChange={(broll) => change({ broll })}
        />
        <ToggleRow
          title="End card"
          description="Logo, call to action and your link for the last 2 seconds (from your brand kit)."
          checked={draft.endCard}
          onChange={(endCard) => change({ endCard })}
        />
        <ToggleRow
          title="“AI-generated” label"
          description="A small “AI-generated” tag in the corner of the video. Every file also carries an AI-generated note inside it, always."
          checked={draft.aiLabel}
          onChange={(aiLabel) => change({ aiLabel })}
        />
        {!draft.aiLabel && data.aiLabelExpected && (
          <p className="rounded-xl border border-warning/40 bg-warning/10 p-3 text-sm" role="note">
            Indian rules (IT Rules 2026) expect AI-made content to be clearly labelled. Keep the
            label on unless your ad shows its own “AI-generated” label.
          </p>
        )}
        {draft.endCard && (
          <div className="max-w-sm space-y-1.5">
            <label htmlFor={`${id}-end-text`} className="text-sm font-medium">
              End-card button text
            </label>
            <Input
              id={`${id}-end-text`}
              value={draft.endCardText}
              maxLength={CTA_MAX_LENGTH}
              placeholder="Empty = your brand kit's call to action"
              onChange={(event) => change({ endCardText: event.target.value })}
              aria-describedby={`${id}-end-text-hint`}
            />
            <p id={`${id}-end-text-hint`} className="text-xs text-muted-foreground">
              Up to {CTA_MAX_LENGTH} characters. Templates fill this in; you can change it.
            </p>
          </div>
        )}
        <ChoiceChips
          legend="Music"
          name={`${id}-music`}
          options={musicMoods.map((mood) => ({ value: mood.id, label: mood.label }))}
          value={draft.music}
          onChange={(music) => change({ music })}
        />
      </FormSection>

      <FormSection
        as="fieldset"
        title="Captions"
        description="Burned into the video: most people watch muted."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {captionStyles.map((style) => {
            const selected = draft.captionStyle === style.id;
            return (
              <label
                key={style.id}
                className={cn(
                  "cursor-pointer space-y-2 rounded-2xl border p-2 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring motion-reduce:transition-none",
                  selected
                    ? "border-brand-violet bg-brand-violet/[0.07]"
                    : "border-border hover:border-border-strong",
                )}
              >
                <input
                  type="radio"
                  name={`${id}-captions`}
                  checked={selected}
                  onChange={() => change({ captionStyle: style.id })}
                  className="sr-only"
                />
                <CaptionPreview style={style.id} />
                <span className="block px-1 text-sm font-medium">{style.label}</span>
                <span className="block px-1 pb-1 text-xs text-muted-foreground">
                  {style.description}
                </span>
              </label>
            );
          })}
        </div>
      </FormSection>

      <FormSection
        title="Brand kit"
        description="Colours, font, logo and call to action for captions and the end card."
      >
        {data.brandKits.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No brand kit yet: the ad uses our clean default look.{" "}
            <Link href={appHref("brandKit")} className="underline underline-offset-3">
              Add your logo and colours
            </Link>
          </p>
        ) : (
          <div className="max-w-sm space-y-1.5">
            <label htmlFor={`${id}-kit`} className="text-sm font-medium">
              Use this brand kit
            </label>
            <select
              id={`${id}-kit`}
              value={draft.brandKitId ?? data.brandKits.find((kit) => kit.isDefault)?.id ?? ""}
              onChange={(event) => change({ brandKitId: event.target.value || null })}
              className={nativeSelectClass}
            >
              {data.brandKits.map((kit) => (
                <option key={kit.id} value={kit.id}>
                  {kit.name}
                  {kit.isDefault ? " (default)" : ""}
                </option>
              ))}
            </select>
          </div>
        )}
      </FormSection>
    </div>
  );
}

export function TrialNote() {
  return (
    <p className="flex items-start gap-2 rounded-xl border border-brand-violet/40 bg-brand-violet/10 p-3 text-sm">
      <LockIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-violet" />
      <span>
        <strong className="font-medium">Watermarked trial:</strong> free-trial credits make Standard
        ads with a small watermark ({freeTrial.ads} ads included).{" "}
        <Link href={appHref("billing")} className="underline underline-offset-3">
          Upgrade
        </Link>{" "}
        for HD, Premium and no watermark.
      </span>
    </p>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <p id={`${id}-title`} className="text-sm font-medium">
          {title}
        </p>
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={(value) => onChange(value)}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-description`}
      />
    </div>
  );
}

/** A small picture of each caption look (the render worker draws the real ones). */
function CaptionPreview({ style }: { style: CaptionStyleId }) {
  return (
    <div
      aria-hidden
      className="relative grid aspect-[4/5] place-items-end overflow-hidden rounded-xl bg-surface-elevated p-2"
    >
      <div className="absolute inset-0 bg-brand-gradient opacity-20" />
      <div className="relative w-full pb-2 text-center">
        {style === "bold-pop" && (
          <p className="font-heading text-xl leading-none font-black text-white uppercase [text-shadow:0_2px_0_rgb(0_0_0/0.8)]">
            Glow <span className="text-brand-cyan">up</span>
          </p>
        )}
        {style === "minimal" && <p className="text-[11px] text-white/90">no more dull skin</p>}
        {style === "karaoke" && (
          <p className="text-sm font-bold text-white">
            no more <span className="rounded bg-brand-violet px-1">dull</span> skin
          </p>
        )}
        {style === "boxed" && (
          <p className="inline-block rounded-md bg-black/80 px-2 py-1 text-xs font-semibold text-white">
            no more dull skin
          </p>
        )}
        {style === "emoji" && (
          <p className="font-heading text-base leading-tight font-extrabold text-white">
            New fave ✨<br />
            serum 👀
          </p>
        )}
      </div>
    </div>
  );
}
