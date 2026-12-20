"use client";

import { CloudOffIcon, RotateCcwIcon } from "lucide-react";
import { useTransition } from "react";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Button } from "@/components/ui/button";
import { useConnection } from "@/lib/use-connection";

/** "This page didn't load" with a Try again button, for the error.tsx files. */
export function LoadError({ retry }: { retry: () => void }) {
  const offline = useConnection() === "offline";
  const [retrying, startRetry] = useTransition();
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <EmptyState
        icon={CloudOffIcon}
        title={offline ? "You're offline" : "This page didn't load"}
        description={
          offline
            ? "Check your internet connection, then try again. Saved work is safe."
            : "Often it's a slow or lost connection. Saved work is safe: please try again."
        }
      >
        <Button type="button" disabled={retrying} onClick={() => startRetry(() => retry())}>
          <RotateCcwIcon
            aria-hidden
            className={retrying ? "animate-spin motion-reduce:animate-none" : undefined}
          />
          Try again
        </Button>
      </EmptyState>
    </div>
  );
}
