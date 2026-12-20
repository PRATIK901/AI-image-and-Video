"use client";

import {
  CheckIcon,
  LinkIcon,
  LoaderCircleIcon,
  PlayIcon,
  RotateCcwIcon,
  SparklesIcon,
  VideoIcon,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { demoContent } from "@config/landing";
import { sampleAds } from "@config/samples";
import { formatPrice } from "@config/site";
import { LazyVideo } from "@/components/marketing/lazy-video";
import { FadeIn } from "@/components/motion/fade-in";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Progress, ProgressLabel, ProgressValue } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

// The demo's stages, in order. Pure front-end animation: nothing is sent anywhere.
const IDLE = 0;
const TYPING = 1;
const PRODUCT = 2;
const HOOKS = 3;
const HOOK_PICKED = 4;
const PRESENTER = 5;
const RENDERING = 6;
const DONE = 7;

const { productUrl, product, hooks, presenters, language } = demoContent;
const chosenHook = hooks[demoContent.chosenHook] ?? "";
const chosenPresenter = presenters[demoContent.chosenPresenter];
const sample = sampleAds.find((ad) => ad.id === demoContent.sampleId) ?? sampleAds[0];
const price = formatPrice(product.price, "INR");

// What the status line says (and what screen readers hear) at each stage.
function statusText(stage: number, hooksShown: number): string {
  switch (stage) {
    case TYPING:
      return "Reading the product link…";
    case PRODUCT:
      return `Product found: ${product.title}, ${price}.`;
    case HOOKS:
      return `Writing hooks… ${hooksShown} of ${hooks.length} ready.`;
    case HOOK_PICKED:
      return `Hook picked: “${chosenHook}”`;
    case PRESENTER:
      return `Presenter ${chosenPresenter.name} selected, speaking ${language}.`;
    case RENDERING:
      return "Rendering your ad…";
    case DONE:
      return "Your ad is ready. (Demo with a sample video.)";
    default:
      return "";
  }
}

// Fade + slide for items that appear during the demo. Space is reserved from
// the start, so the card never jumps around.
function reveal(visible: boolean) {
  return {
    initial: false as const,
    animate: visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 },
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
    "aria-hidden": !visible || undefined,
  };
}

// Interactive fake demo: click "See it work" and watch a link turn into an ad.
export function DemoCard({ className }: { className?: string }) {
  const reduceMotion = useReducedMotion() === true;
  const [stage, setStage] = useState(IDLE);
  const [typed, setTyped] = useState(0);
  const [hooksShown, setHooksShown] = useState(0);
  const [progress, setProgress] = useState(0);
  const timers = useRef<number[]>([]);
  const phoneRef = useRef<HTMLDivElement>(null);

  function clearTimers() {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current.length = 0;
  }

  // Stop all timers if the visitor leaves the page mid-demo.
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function start() {
    clearTimers();
    if (reduceMotion) {
      // Reduced motion: skip the animation and show the finished result.
      setTyped(productUrl.length);
      setHooksShown(hooks.length);
      setProgress(100);
      setStage(DONE);
      return;
    }

    setStage(TYPING);
    setTyped(0);
    setHooksShown(0);
    setProgress(0);

    let time = 250; // ms from the click
    const at = (fn: () => void) => timers.current.push(window.setTimeout(fn, time));

    for (let chars = 1; chars <= productUrl.length; chars++) {
      at(() => setTyped(chars)); // the URL types itself
      time += 28;
    }
    time += 350;
    at(() => setStage(PRODUCT));
    time += 900;
    at(() => setStage(HOOKS));
    for (let count = 1; count <= hooks.length; count++) {
      at(() => setHooksShown(count)); // hooks appear one by one
      time += 550;
    }
    time += 250;
    at(() => setStage(HOOK_PICKED));
    time += 900;
    at(() => setStage(PRESENTER));
    time += 1000;
    at(() => {
      setStage(RENDERING);
      // On phones the mockup sits below the steps: bring it into view (no-op if visible).
      phoneRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    for (let percent = 4; percent <= 100; percent += 4) {
      at(() => setProgress(percent));
      time += 95;
    }
    time += 250;
    at(() => setStage(DONE));
  }

  const status = statusText(stage, hooksShown);
  const running = stage > IDLE && stage < DONE;

  return (
    <FadeIn className={className}>
      <div className="relative isolate overflow-hidden rounded-3xl glass p-4 sm:p-8">
        <div
          aria-hidden
          className="absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-brand-gradient opacity-20 blur-3xl"
        />

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-2xl font-bold sm:text-3xl">{demoContent.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              {demoContent.description}
            </p>
          </div>
          <Button size="lg" onClick={start} className="w-full sm:w-auto">
            {stage === IDLE ? (
              <PlayIcon data-icon="inline-start" />
            ) : (
              <RotateCcwIcon data-icon="inline-start" />
            )}
            {stage === IDLE ? demoContent.button.start : demoContent.button.replay}
          </Button>
        </div>

        {/* Screen readers hear each step as it happens */}
        <p aria-live="polite" className="sr-only">
          {status}
        </p>

        <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[1fr_auto] lg:gap-12">
          {/* Left: the "app" */}
          <div className="min-w-0 space-y-5">
            {/* 1. URL types itself */}
            <div className="flex h-12 items-center gap-3 rounded-xl border border-border bg-black/30 px-4">
              <LinkIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <p className="min-w-0 truncate text-sm sm:text-base">
                {typed > 0 ? (
                  <span>{productUrl.slice(0, typed)}</span>
                ) : (
                  <span className="text-muted-foreground">Paste your product link</span>
                )}
                {stage === TYPING && (
                  <span
                    aria-hidden
                    className="ml-0.5 inline-block h-4 w-px translate-y-0.5 animate-pulse bg-foreground motion-reduce:animate-none"
                  />
                )}
              </p>
            </div>

            {/* 2. Product card */}
            <motion.div
              {...reveal(stage >= PRODUCT)}
              className="flex items-center gap-4 rounded-xl border border-border bg-white/[0.03] p-3"
            >
              <Image
                src={product.image}
                alt={product.imageAlt}
                width={64}
                height={64}
                className="size-16 shrink-0 rounded-lg"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{product.title}</p>
                <p className="text-brand-gradient font-heading text-lg font-bold">{price}</p>
                <p className="truncate text-xs text-muted-foreground">{product.store}</p>
              </div>
              <span className="hidden items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs text-success sm:inline-flex">
                <CheckIcon aria-hidden className="size-3" /> Found
              </span>
            </motion.div>

            {/* 3. Hooks appear one by one, then one is picked */}
            <div>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                <SparklesIcon aria-hidden className="size-3.5 text-brand-violet" /> AI hooks
              </p>
              <ul className="space-y-2">
                {hooks.map((hook, index) => {
                  const picked = stage >= HOOK_PICKED && index === demoContent.chosenHook;
                  const dimmed = stage >= HOOK_PICKED && !picked;
                  return (
                    <motion.li
                      key={hook}
                      {...reveal(stage >= HOOKS && index < hooksShown)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-[border-color,background-color,opacity] duration-300",
                        picked
                          ? "border-brand-violet/60 bg-brand-violet/10"
                          : "border-border bg-white/[0.03]",
                        dimmed && "opacity-50",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center rounded-full border text-[10px] transition-colors",
                          picked
                            ? "border-transparent bg-brand-gradient text-primary-foreground"
                            : "border-border-strong text-muted-foreground",
                        )}
                      >
                        {picked ? <CheckIcon aria-hidden className="size-3" /> : index + 1}
                      </span>
                      <span className="min-w-0">{hook}</span>
                    </motion.li>
                  );
                })}
              </ul>
            </div>

            {/* 4. A presenter is selected */}
            <div>
              <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                AI presenter · {language}
              </p>
              <ul
                className={cn(
                  "flex gap-3 transition-opacity duration-300",
                  stage < HOOK_PICKED && "opacity-40",
                )}
              >
                {presenters.map((presenter, index) => {
                  const selected = stage >= PRESENTER && index === demoContent.chosenPresenter;
                  return (
                    <li key={presenter.name} className="flex flex-col items-center gap-1">
                      <motion.div
                        animate={selected ? { scale: 1.1 } : { scale: 1 }}
                        transition={{ type: "spring", stiffness: 320, damping: 18 }}
                        className={cn(
                          "relative rounded-full ring-2 ring-offset-2 ring-offset-background transition-shadow",
                          selected ? "ring-brand-cyan" : "ring-transparent",
                        )}
                      >
                        <Avatar className="size-11 sm:size-12">
                          <AvatarFallback className="bg-surface-elevated text-sm font-semibold">
                            {presenter.initials}
                          </AvatarFallback>
                        </Avatar>
                        {selected && (
                          <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full bg-brand-cyan text-background">
                            <CheckIcon aria-hidden className="size-3" />
                          </span>
                        )}
                      </motion.div>
                      <span
                        className={cn(
                          "text-xs",
                          selected ? "text-foreground" : "text-muted-foreground",
                        )}
                      >
                        {presenter.name}
                        {selected && <span className="sr-only"> (selected)</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Visible status line */}
            <p
              className="flex min-h-5 items-center gap-2 text-sm text-muted-foreground"
              aria-hidden
            >
              {running && (
                <LoaderCircleIcon className="size-4 animate-spin text-brand-cyan motion-reduce:animate-none" />
              )}
              {stage === DONE && <CheckIcon className="size-4 text-success" />}
              {status}
            </p>
          </div>

          {/* Right: phone that "renders" and then plays the ad */}
          <div ref={phoneRef} className="mx-auto w-[220px] scroll-my-6 sm:w-[250px]">
            <div className="relative aspect-[9/16] overflow-hidden rounded-[2rem] border-4 border-surface-elevated bg-surface shadow-2xl ring-1 shadow-black/60 ring-white/10">
              <span
                aria-hidden
                className="absolute top-2 left-1/2 z-20 h-2 w-14 -translate-x-1/2 rounded-full bg-black/70"
              />

              {stage < RENDERING && (
                <div className="absolute inset-0 grid place-items-center p-6 text-center">
                  <div>
                    <VideoIcon aria-hidden className="mx-auto size-8 text-muted-foreground/60" />
                    <p className="mt-2 text-xs text-muted-foreground">Your ad appears here</p>
                  </div>
                </div>
              )}

              {/* Blurred preview, mounted early so it is already loaded when rendering starts */}
              <Image
                src={sample.poster}
                alt=""
                fill
                sizes="250px"
                className={cn(
                  "scale-110 object-cover blur-md transition-opacity duration-500",
                  stage === RENDERING ? "opacity-60" : "opacity-0",
                )}
              />
              {stage === RENDERING && (
                <div className="absolute inset-x-4 bottom-6 z-10 rounded-xl bg-black/60 p-3 backdrop-blur">
                  <Progress value={progress} className="gap-2">
                    <ProgressLabel className="text-xs">Rendering…</ProgressLabel>
                    <ProgressValue className="text-xs" />
                  </Progress>
                </div>
              )}

              {stage === DONE && (
                <motion.div
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5 }}
                  className="absolute inset-0"
                >
                  <LazyVideo
                    src={sample.video}
                    poster={sample.poster}
                    playing={!reduceMotion}
                    className="absolute inset-0 size-full object-cover"
                  />
                  <div className="absolute inset-x-3 top-6 flex items-center justify-between">
                    <span className="rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur">
                      {language}
                    </span>
                    <span
                      title="AI-generated"
                      className="rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white/80 uppercase backdrop-blur"
                    >
                      AI
                    </span>
                  </div>
                  {/* The picked hook as the ad's opening caption */}
                  <p className="absolute inset-x-3 bottom-[24%] rounded-lg bg-black/65 px-3 py-2 text-center text-sm leading-snug font-semibold text-white">
                    {chosenHook}
                  </p>
                </motion.div>
              )}
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground">
              Demo only · sample video
            </p>
          </div>
        </div>
      </div>
    </FadeIn>
  );
}
