"use client";

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CloudIcon,
  KeyboardIcon,
  LoaderCircleIcon,
  RotateCcwIcon,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { wizardSteps } from "@config/ad-style";
import { createAdHref } from "@config/app";
import { languageById } from "@config/scripts";
import { saveDraft } from "@/app/(dashboard)/app/create/draft-actions";
import { ShortcutsDialog, useSingleKeys } from "@/components/create/shortcuts-dialog";
import { StepFormats } from "@/components/create/step-formats";
import { StepPresenter } from "@/components/create/step-presenter";
import { StepProduct } from "@/components/create/step-product";
import { generateButtonId, StepReview } from "@/components/create/step-review";
import { StepScript } from "@/components/create/step-script";
import { StepStyle } from "@/components/create/step-style";
import { StepVoice } from "@/components/create/step-voice";
import type { WizardData } from "@/components/create/wizard-types";
import { WizardProgress } from "@/components/create/wizard-progress";
import type { ScriptFlags } from "@/components/scripts/script-editor";
import { Button } from "@/components/ui/button";
import { draftProblems, type AdDraft } from "@/lib/ad-draft";
import { isTypingTarget, wizardShortcut } from "@/lib/shortcuts";
import { cn } from "@/lib/utils";

// The create-ad wizard (/app/create): 7 steps with a progress bar and sliding transitions.
// Every change is saved as a draft (ad_projects, status "draft") about a second later, and the
// address becomes /app/create?draft=<id>, so the user can leave and come back.
// Keyboard shortcuts ("?" lists them): src/lib/shortcuts.ts.

const SAVE_DELAY_MS = 900;
type SaveState = "idle" | "saving" | "saved" | "error";

const noFlags: ScriptFlags = { script: [], hooks: [] };

// Steps slide in from the side we're going to (Motion keeps only the fade for reduced motion).
const slide = {
  enter: (direction: number) => ({ opacity: 0, x: direction * 32 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -32 }),
};

/** draftProblems() plus checks that need the libraries (presenter / voice language). */
function stepProblems(draft: AdDraft, data: WizardData) {
  const problems = draftProblems(draft);
  const adLanguage = languageById(draft.language).adLanguage;
  const presenter = data.presenters.find((item) => item.id === draft.presenterId);
  if (draft.presenterId && !presenter)
    problems.presenter = "This presenter isn't available any more.";
  else if (presenter && !presenter.languages.includes(adLanguage)) {
    problems.presenter = `${presenter.name} doesn't present in ${languageById(draft.language).name}. Pick another presenter.`;
  }
  const voice = data.voices.find((item) => item.id === draft.voiceId);
  if (draft.voiceId && voice?.language !== adLanguage) {
    problems.voice = `Pick a ${languageById(draft.language).name} voice.`;
  }
  return problems;
}

export function AdWizard({
  data,
  initialDraft,
  initialProjectId,
}: {
  data: WizardData;
  initialDraft: AdDraft;
  initialProjectId: string | null;
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [flags, setFlags] = useState<ScriptFlags>(noFlags);
  const [direction, setDirection] = useState(1);
  const [shownProblem, setShownProblem] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>(initialProjectId ? "saved" : "idle");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const singleKeys = useSingleKeys();
  const heading = useRef<HTMLHeadingElement>(null);

  // Saving: one save at a time, the newest draft wins.
  const projectId = useRef(initialProjectId);
  const dirty = useRef(false);
  const latest = useRef(draft);
  const queue = useRef<Promise<void>>(Promise.resolve());

  const save = useCallback(() => {
    const run = async () => {
      if (!dirty.current) return;
      dirty.current = false;
      setSaveState("saving");
      const result = await saveDraft(projectId.current, latest.current);
      if ("error" in result) {
        setSaveState("error");
        return;
      }
      if (!projectId.current) {
        projectId.current = result.projectId;
        // keep the draft in the address (no reload): refresh or come back later
        window.history.replaceState(null, "", createAdHref({ draft: result.projectId }));
      }
      setSaveState(dirty.current ? "saving" : "saved");
    };
    queue.current = queue.current.then(run, run);
    return queue.current;
  }, []);

  // Save shortly after the last change.
  useEffect(() => {
    if (!dirty.current) return;
    const timer = window.setTimeout(save, SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [draft, save]);

  // Unsaved changes: save before the tab closes if we can, and warn.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty.current) return;
      void save();
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [save]);

  const change = useCallback((patch: Partial<AdDraft> | ((draft: AdDraft) => Partial<AdDraft>)) => {
    setDraft((current) => {
      const next = { ...current, ...(typeof patch === "function" ? patch(current) : patch) };
      latest.current = next;
      dirty.current = true;
      return next;
    });
    setShownProblem(null);
  }, []);

  const problems = stepProblems(draft, data);
  const stepIndex = draft.step - 1;
  const step = wizardSteps[stepIndex];
  // A step can be opened when every step before it is done.
  const reachable = (index: number) =>
    wizardSteps.slice(0, index).every((item) => !problems[item.id]);

  function goTo(target: number) {
    if (target === draft.step) return;
    setDirection(target > draft.step ? 1 : -1);
    change({ step: target });
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
    // move keyboard / screen-reader focus to the new step's heading
    window.requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  function next() {
    const problem = problems[step.id];
    if (problem) setShownProblem(problem);
    else goTo(draft.step + 1);
  }

  /** Saves now (e.g. before Generate); returns the draft's id. */
  async function flush() {
    dirty.current = true;
    await save();
    return projectId.current;
  }

  /** A step by its number key: only when the steps before it are done. */
  function openStep(target: number) {
    if (target <= draft.step || reachable(target - 1)) {
      goTo(target);
      return;
    }
    const missing = wizardSteps.find((item) => problems[item.id]);
    if (missing) toast.info(`Finish “${missing.label}” first. ${problems[missing.id]}`);
  }

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    // a dialog (or the command palette) is open: its own keys count
    if (event.defaultPrevented || document.querySelector("[role=dialog]")) return;
    const shortcut = wizardShortcut(event, {
      typing: isTypingTarget(event.target),
      singleKeys,
      steps: wizardSteps.length,
    });
    if (!shortcut) return;
    event.preventDefault();
    if (shortcut.type === "help") setShortcutsOpen(true);
    else if (shortcut.type === "step") openStep(shortcut.step);
    else if (shortcut.type === "back") goTo(Math.max(1, draft.step - 1));
    else if (shortcut.type === "save") {
      void flush().then((id) => {
        if (id && !dirty.current) toast.success("Draft saved.", { id: "draft-saved" });
        else toast.error("Couldn't save the draft. Check your connection.", { id: "draft-saved" });
      });
    } else if (step.id === "review") {
      // Generating spends credits: only point at the button, the user presses it.
      document.getElementById(generateButtonId)?.focus();
    } else next();
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => onShortcut(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const stepProps = { draft, change, data };

  return (
    <div className="space-y-6">
      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <div className="space-y-3">
        <WizardProgress
          current={draft.step}
          done={(index) => !problems[wizardSteps[index].id]}
          reachable={reachable}
          onPick={(index) => goTo(index + 1)}
        />
        <div className="flex items-center justify-between gap-3 text-sm">
          <p className="text-muted-foreground">
            Step {draft.step} of {wizardSteps.length}
          </p>
          <div className="flex items-center gap-2">
            <SaveStatus state={saveState} onRetry={() => void flush()} />
            {/* keyboards only: not on phones and tablets */}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setShortcutsOpen(true)}
              aria-label="Keyboard shortcuts"
              title="Keyboard shortcuts (?)"
              className="hidden pointer-fine:inline-flex"
            >
              <KeyboardIcon aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      {/* steps slide in from the side: don't let them widen the page on phones */}
      <div className="relative -mx-4 overflow-x-clip px-4 sm:-mx-6 sm:px-6">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.section
            key={step.id}
            custom={direction}
            variants={slide}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.22, ease: "easeOut" }}
            aria-labelledby="wizard-step-heading"
            className="space-y-5"
          >
            <h2
              id="wizard-step-heading"
              ref={heading}
              tabIndex={-1}
              className="font-heading text-2xl font-semibold tracking-tight outline-none sm:text-3xl"
            >
              {step.label}
            </h2>
            {step.id === "product" && <StepProduct {...stepProps} />}
            {step.id === "script" && <StepScript {...stepProps} flags={flags} onFlags={setFlags} />}
            {step.id === "presenter" && <StepPresenter {...stepProps} />}
            {step.id === "voice" && <StepVoice {...stepProps} onRewrite={() => goTo(2)} />}
            {step.id === "style" && <StepStyle {...stepProps} />}
            {step.id === "formats" && <StepFormats {...stepProps} />}
            {step.id === "review" && (
              <StepReview
                {...stepProps}
                problems={problems}
                onEdit={goTo}
                onFlags={setFlags}
                flush={flush}
              />
            )}
          </motion.section>
        </AnimatePresence>
      </div>

      {/* Back / Next, always in reach on phones (above the tab bar). */}
      {step.id !== "review" && (
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 space-y-2 rounded-2xl border border-border-strong bg-background/85 p-3 backdrop-blur-xl max-sm:p-2 lg:bottom-4">
          {shownProblem && (
            <p role="alert" className="text-sm text-warning">
              {shownProblem}
            </p>
          )}
          <div className="flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={() => goTo(draft.step - 1)}
              disabled={draft.step === 1}
            >
              <ArrowLeftIcon aria-hidden />
              Back
            </Button>
            <Button type="button" size="lg" onClick={next} className="max-sm:flex-1">
              {wizardSteps[stepIndex + 1]?.label ?? "Next"}
              <ArrowRightIcon aria-hidden />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function SaveStatus({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state === "error") {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={onRetry} className="text-warning">
        <RotateCcwIcon aria-hidden />
        Not saved. Try again
      </Button>
    );
  }
  return (
    <p
      role="status"
      aria-live="polite"
      className={cn(
        "flex items-center gap-1.5 text-muted-foreground",
        state === "idle" && "invisible",
      )}
    >
      {state === "saving" ? (
        <LoaderCircleIcon
          aria-hidden
          className="size-3.5 animate-spin motion-reduce:animate-none"
        />
      ) : state === "saved" ? (
        <CheckIcon aria-hidden className="size-3.5 text-success" />
      ) : (
        <CloudIcon aria-hidden className="size-3.5" />
      )}
      {state === "saving" ? "Saving…" : state === "saved" ? "Draft saved" : "Not saved yet"}
    </p>
  );
}
