"use client";

import { FileClockIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { wizardSteps } from "@config/ad-style";
import { createAdHref } from "@config/app";
import { deleteDraft } from "@/app/(dashboard)/app/create/draft-actions";
import { Button } from "@/components/ui/button";

// "Continue a draft" on /app/create: the newest unfinished ads, with the step they stopped at.

export type DraftSummary = { id: string; name: string; step: number; updatedAt: string };

const timeAgo = (iso: string) => {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export function DraftList({ drafts }: { drafts: DraftSummary[] }) {
  const router = useRouter();
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const [, startDelete] = useTransition();
  const shown = drafts.filter((draft) => !removed.has(draft.id));
  if (shown.length === 0) return null;

  function remove(draft: DraftSummary) {
    setRemoved((current) => new Set(current).add(draft.id)); // hide at once
    startDelete(async () => {
      const result = await deleteDraft(draft.id).catch(() => ({
        error: "Couldn't delete the draft. Check your connection.",
      }));
      if ("error" in result) {
        setRemoved((current) => {
          const next = new Set(current);
          next.delete(draft.id);
          return next;
        });
        toast.error(result.error);
      } else {
        toast.success(`Draft “${draft.name}” deleted.`);
        router.refresh();
      }
    });
  }

  return (
    <section aria-labelledby="draft-list" className="space-y-3">
      <h2 id="draft-list" className="text-sm font-medium text-muted-foreground">
        Continue a draft
      </h2>
      <ul className="flex snap-x gap-3 overflow-x-auto py-1">
        {shown.map((draft) => (
          <li
            key={draft.id}
            className="flex min-w-60 card-hover snap-start items-center gap-2 rounded-2xl border border-border bg-surface p-2 pl-3"
          >
            <FileClockIcon aria-hidden className="size-5 shrink-0 text-brand-violet" />
            <Link
              href={createAdHref({ draft: draft.id })}
              className="min-w-0 flex-1 rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="block truncate text-sm font-medium">{draft.name}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {wizardSteps[draft.step - 1]?.label} ·{" "}
                <span suppressHydrationWarning>{timeAgo(draft.updatedAt)}</span>
              </span>
            </Link>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => remove(draft)}
              aria-label={`Delete draft ${draft.name}`}
            >
              <Trash2Icon aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
