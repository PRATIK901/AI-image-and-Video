import { ArrowRightIcon, CheckIcon } from "lucide-react";
import Link from "next/link";
import { onboardingChecklist, type ChecklistId } from "@config/app";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

/** "Get started" card with 3 steps. Hidden once everything is done. */
export function OnboardingChecklist({ done }: { done: Record<ChecklistId, boolean> }) {
  const completed = onboardingChecklist.filter((step) => done[step.id]).length;
  if (completed === onboardingChecklist.length) return null;

  return (
    <section aria-labelledby="checklist-title" className="rounded-2xl glass p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="checklist-title" className="font-heading text-lg font-semibold">
          Get set up
        </h2>
        <span className="text-sm text-muted-foreground">
          {completed} of {onboardingChecklist.length} done
        </span>
      </div>
      <Progress
        value={(completed / onboardingChecklist.length) * 100}
        className="mt-3"
        aria-label="Setup progress"
      />
      <ol className="mt-4 grid gap-2 md:grid-cols-3">
        {onboardingChecklist.map((step, index) => {
          const isDone = done[step.id];
          return (
            <li key={step.id}>
              <Link
                href={step.href}
                className={cn(
                  "group flex h-full items-start gap-3 rounded-xl border border-border p-3 outline-none hover:border-border-strong hover:bg-white/[0.03] focus-visible:ring-3 focus-visible:ring-ring/60",
                  isDone && "opacity-60",
                )}
              >
                <span
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                    isDone ? "bg-success/15 text-success" : "bg-white/[0.07]",
                  )}
                >
                  {isDone ? <CheckIcon aria-hidden className="size-4" /> : index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-sm font-medium", isDone && "line-through")}>
                    {step.title}
                    <span className="sr-only">{isDone ? " (done)" : " (to do)"}</span>
                  </span>
                  <span className="block text-xs text-muted-foreground">{step.description}</span>
                </span>
                {!isDone && (
                  <ArrowRightIcon
                    aria-hidden
                    className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                )}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
