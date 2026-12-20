"use client";

import { CheckIcon } from "lucide-react";
import { motion } from "motion/react";
import { wizardSteps } from "@config/ad-style";
import { cn } from "@/lib/utils";

// The wizard's progress: a gradient bar that fills up, and the steps as buttons (open a step
// once the steps before it are done). Phones show numbers; wider screens also show names.

export function WizardProgress({
  current,
  done,
  reachable,
  onPick,
}: {
  /** Current step, 1-based. */
  current: number;
  done: (index: number) => boolean;
  reachable: (index: number) => boolean;
  onPick: (index: number) => void;
}) {
  const fill = ((current - 1) / (wizardSteps.length - 1)) * 100;
  return (
    <nav aria-label="Create-ad steps" className="space-y-3">
      <div
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={wizardSteps.length}
        aria-valuenow={current}
        aria-valuetext={`Step ${current} of ${wizardSteps.length}: ${wizardSteps[current - 1].label}`}
        className="h-1.5 overflow-hidden rounded-full bg-white/10"
      >
        <motion.div
          className="h-full rounded-full bg-brand-gradient"
          initial={false}
          animate={{ width: `${Math.max(4, fill)}%` }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        />
      </div>
      <ol className="grid grid-cols-7 gap-1">
        {wizardSteps.map((step, index) => {
          const isCurrent = index + 1 === current;
          const isDone = done(index) && !isCurrent;
          const open = reachable(index);
          return (
            <li key={step.id} className="min-w-0">
              <button
                type="button"
                disabled={!open}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => onPick(index)}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-1 rounded-lg p-1 text-center text-[11px] transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed motion-reduce:transition-none sm:text-xs touch:min-h-11",
                  isCurrent ? "text-foreground" : "text-muted-foreground",
                  open && !isCurrent && "hover:text-foreground",
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-7 place-items-center rounded-full border text-xs font-semibold",
                    isCurrent && "border-transparent bg-brand-gradient text-white",
                    isDone && "border-brand-violet/60 bg-brand-violet/15 text-foreground",
                    !isCurrent && !isDone && "border-border",
                  )}
                >
                  {isDone ? <CheckIcon className="size-3.5" /> : index + 1}
                </span>
                <span className={cn("hidden w-full truncate sm:block", isCurrent && "font-medium")}>
                  {step.label}
                </span>
                <span className="sr-only sm:hidden">{step.label}</span>
                {isDone && <span className="sr-only"> (done)</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
