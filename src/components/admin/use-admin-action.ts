"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import type { AdminResult } from "@/server/admin";

/**
 * Runs an admin server action: shows its answer as a toast and reloads the page's data when it
 * worked. Returns true when it worked.
 */
export function useAdminAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function run(action: () => Promise<AdminResult>, onDone?: () => void) {
    startTransition(async () => {
      const result = await action();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(result.ok);
      onDone?.();
      router.refresh();
    });
  }

  return { pending, run };
}

/** The look of the admin forms' native selects (same as the billing forms). */
export const adminSelectClass =
  "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/60";
