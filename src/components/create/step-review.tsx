"use client";

import {
  ArrowLeftIcon,
  LoaderCircleIcon,
  PencilIcon,
  SparklesIcon,
  TriangleAlertIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  adFormats,
  captionStyles,
  musicMoods,
  wizardSteps,
  type WizardStepId,
} from "@config/ad-style";
import { appHref } from "@config/app";
import { labelOf } from "@config/labels";
import { languageById } from "@config/scripts";
import {
  generateAd,
  priceDraft,
  type DraftPrice,
  type GenerateProblem,
} from "@/app/(dashboard)/app/create/draft-actions";
import { TrialNote } from "@/components/create/step-style";
import type { StepProps } from "@/components/create/wizard-types";
import { FlagList, type ScriptFlags } from "@/components/scripts/script-editor";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button } from "@/components/ui/button";
import { adOrder, selectedHooks } from "@/lib/ad-draft";
import { cn } from "@/lib/utils";

// Step 7: everything at a glance (each part has "Edit"), the live price from estimateCredits()
// with the balance after, and "Generate". On free-trial credits the ad is Standard and
// watermarked.

/** Ctrl / Cmd + Enter on this step moves here (it never spends credits by itself). */
export const generateButtonId = "generate-ad";

export function StepReview({
  draft,
  data,
  problems,
  onEdit,
  onFlags,
  flush,
}: StepProps & {
  problems: Partial<Record<WizardStepId, string>>;
  onEdit: (step: number) => void;
  onFlags: (flags: ScriptFlags) => void;
  /** Saves the draft now; returns its id. */
  flush: () => Promise<string | null>;
}) {
  const router = useRouter();
  const [price, setPrice] = useState<DraftPrice | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [problem, setProblem] = useState<GenerateProblem | null>(null);
  const [generating, startGenerating] = useTransition();

  // Price again whenever the order changes (tier, hooks, language).
  const order = JSON.stringify(adOrder(draft));
  useEffect(() => {
    let current = true;
    void priceDraft(JSON.parse(order)).then((result) => {
      if (!current) return;
      if ("error" in result) setPriceError(result.error);
      else {
        setPrice(result);
        setPriceError(null);
      }
    });
    return () => {
      current = false;
    };
  }, [order]);

  const product = data.products.find((item) => item.id === draft.productId);
  const presenter = data.presenters.find((item) => item.id === draft.presenterId);
  const voice = data.voices.find((item) => item.id === draft.voiceId);
  const kit = data.brandKits.find((item) => item.id === draft.brandKitId);
  const tier = data.tiers.find((item) => item.id === (data.trialOnly ? "standard" : draft.tier));
  const hooks = selectedHooks(draft.script);
  const unfinished = wizardSteps.filter((step) => step.id !== "review" && problems[step.id]);
  const after = price ? price.balance - price.estimate.total : null;
  const short = after !== null && after < 0;

  function generate() {
    setProblem(null);
    startGenerating(async () => {
      const projectId = await flush();
      if (!projectId) {
        setProblem({ error: "Couldn't save your draft. Check your connection and try again." });
        return;
      }
      const result = await generateAd(projectId, draft);
      if ("href" in result) {
        toast.success("Your ad is being made. You can watch every step here.");
        // in the same transition: the button stays busy until the ad's page is open
        startGenerating(() => router.push(result.href));
        return;
      }
      setProblem(result);
      if (result.flags) onFlags({ script: result.flags, hooks: [] });
    });
  }

  const rows: { step: WizardStepId; label: string; value: React.ReactNode }[] = [
    { step: "product", label: "Product", value: product?.name ?? "—" },
    {
      step: "script",
      label: "Hooks",
      value:
        hooks.length > 0 ? (
          <ol className="list-decimal space-y-1 pl-4">
            {hooks.map((hook, index) => (
              <li key={index} className="line-clamp-2">
                {hook.text}
              </li>
            ))}
          </ol>
        ) : (
          "—"
        ),
    },
    { step: "presenter", label: "Presenter", value: presenter?.name ?? "—" },
    {
      step: "voice",
      label: "Voice",
      value: voice ? `${voice.name} · ${languageById(draft.language).name} · ${draft.speed}×` : "—",
    },
    {
      step: "style",
      label: "Style",
      value: [
        tier?.label,
        draft.broll ? "B-roll" : "No B-roll",
        `${labelOf(captionStyles, draft.captionStyle)} captions`,
        labelOf(musicMoods, draft.music),
        kit?.name,
        draft.endCard
          ? draft.endCardText
            ? `End card: “${draft.endCardText}”`
            : "End card"
          : "No end card",
        draft.aiLabel ? "“AI-generated” label" : "No visible AI label",
      ]
        .filter(Boolean)
        .join(" · "),
    },
    {
      step: "formats",
      label: "Formats",
      value: draft.formats.map((format) => labelOf(adFormats, format)).join(", "),
    },
  ];

  return (
    <div className="space-y-5">
      {data.trialOnly && <TrialNote />}

      <dl className="divide-y divide-border rounded-2xl border border-border bg-surface">
        {rows.map((row) => {
          const index = wizardSteps.findIndex((step) => step.id === row.step);
          return (
            <div key={row.step} className="flex items-start gap-3 p-4">
              <dt className="w-24 shrink-0 text-sm text-muted-foreground">{row.label}</dt>
              <dd className={cn("min-w-0 flex-1 text-sm", problems[row.step] && "text-warning")}>
                {problems[row.step] ?? row.value}
              </dd>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onEdit(index + 1)}
                aria-label={`Edit ${row.label.toLowerCase()}`}
              >
                <PencilIcon aria-hidden />
                Edit
              </Button>
            </div>
          );
        })}
      </dl>

      <section
        aria-labelledby="review-price"
        className="space-y-3 rounded-2xl border border-border-strong bg-surface p-4 sm:p-5"
      >
        <h3 id="review-price" className="font-heading text-lg font-semibold">
          Credits
        </h3>
        {!price ? (
          <p role="status" className="text-sm text-muted-foreground">
            {priceError ?? "Working out the price…"}
          </p>
        ) : (
          <>
            <ul className="space-y-1.5 text-sm">
              {price.estimate.lines.map((line) => (
                <li key={line.id} className="flex justify-between gap-3">
                  <span className="text-muted-foreground">
                    {line.label} × {line.quantity}
                  </span>
                  <span className="tabular-nums">{line.credits}</span>
                </li>
              ))}
            </ul>
            <div className="space-y-1.5 border-t border-border pt-3 text-sm">
              <p className="flex justify-between gap-3 font-heading text-base font-semibold">
                <span>Total</span>
                <span>
                  <AnimatedNumber value={price.estimate.total} from={0} /> credits
                </span>
              </p>
              <p className="flex justify-between gap-3 text-muted-foreground">
                <span>Your balance</span>
                <span className="tabular-nums">{price.balance.toLocaleString("en-IN")}</span>
              </p>
              <p
                className={cn(
                  "flex justify-between gap-3 font-medium",
                  short ? "text-warning" : "text-foreground",
                )}
              >
                <span>Balance after</span>
                <AnimatedNumber value={after ?? 0} from={price.balance} />
              </p>
            </div>
            {short && (
              <p className="flex items-start gap-2 text-sm text-warning">
                <TriangleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  Not enough credits.{" "}
                  <Link href={appHref("billing")} className="underline underline-offset-3">
                    Top up or upgrade
                  </Link>
                  , or pick fewer hooks or a lower tier.
                </span>
              </p>
            )}
          </>
        )}
      </section>

      {problem && (
        <div
          role="alert"
          className="space-y-2 rounded-xl border border-warning/40 bg-warning/10 p-3"
        >
          <p className="text-sm font-medium">{problem.error}</p>
          {problem.flags && <FlagList flags={problem.flags} />}
          <div className="flex flex-wrap gap-2">
            {problem.step && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEdit(problem.step!)}
              >
                Go to {wizardSteps[problem.step - 1].label.toLowerCase()}
              </Button>
            )}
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
        </div>
      )}

      {/* Back / Generate, always in reach, with the reason when Generate is off. */}
      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 space-y-2 rounded-2xl border border-border-strong bg-background/85 p-3 backdrop-blur-xl max-sm:p-2 lg:bottom-4">
        {(unfinished.length > 0 || short) && (
          <p role="status" className="px-1 text-sm text-warning">
            {unfinished.length > 0
              ? `Finish ${unfinished.map((step) => step.label.toLowerCase()).join(", ")} first.`
              : "Not enough credits for this ad."}
          </p>
        )}
        <div className="flex items-center justify-between gap-3">
          <Button type="button" variant="ghost" onClick={() => onEdit(wizardSteps.length - 1)}>
            <ArrowLeftIcon aria-hidden />
            Back
          </Button>
          <Button
            type="button"
            size="lg"
            id={generateButtonId}
            onClick={generate}
            className="max-sm:flex-1"
            disabled={generating || unfinished.length > 0 || !price || short}
          >
            {generating ? (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            ) : (
              <SparklesIcon aria-hidden />
            )}
            {generating
              ? "Starting…"
              : price
                ? `Generate · ${price.estimate.total} credits`
                : "Generate"}
          </Button>
        </div>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Every ad is made with AI and labelled as AI-generated.
      </p>
    </div>
  );
}
