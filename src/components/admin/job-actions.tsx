"use client";

import { RefreshCwIcon, RotateCcwIcon, SquareIcon, UndoIcon } from "lucide-react";
import { useState } from "react";
import {
  adminRecheckJob,
  adminRefundJob,
  adminRetryJob,
  adminStopJob,
} from "@/app/admin/jobs/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAdminAction } from "@/components/admin/use-admin-action";

// The admin's fixes for one job on /admin/jobs. Which buttons show depends on the job:
// unfinished → check again / stop (refunds); failed ad job → retry; finished with credits
// spent → refund (with a note the customer sees).

export function JobActions({
  jobId,
  status,
  canRetry,
  canRefund,
}: {
  jobId: string;
  status: string;
  canRetry: boolean;
  canRefund: boolean;
}) {
  const { pending, run } = useAdminAction();
  const [note, setNote] = useState("");
  const unfinished = status === "queued" || status === "running";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {unfinished && (
          <>
            <Button
              variant="outline"
              disabled={pending}
              onClick={() => run(() => adminRecheckJob(jobId))}
            >
              <RefreshCwIcon aria-hidden />
              Ask the provider again
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => {
                if (window.confirm("Stop this job? It fails and its credits go back.")) {
                  run(() => adminStopJob(jobId));
                }
              }}
            >
              <SquareIcon aria-hidden />
              Stop and refund
            </Button>
          </>
        )}
        {canRetry && (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => run(() => adminRetryJob(jobId))}
          >
            <RotateCcwIcon aria-hidden />
            Retry the ad
          </Button>
        )}
      </div>
      {canRefund && (
        <form
          className="flex max-w-xl flex-wrap gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            run(
              () => adminRefundJob({ jobId, note }),
              () => setNote(""),
            );
          }}
        >
          <Input
            aria-label="Why (the customer sees this note)"
            placeholder="Why (the customer sees this), e.g. Blurry presenter"
            className="min-w-60 flex-1"
            maxLength={200}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <Button type="submit" variant="outline" disabled={pending || note.trim().length < 3}>
            <UndoIcon aria-hidden />
            Refund its credits
          </Button>
        </form>
      )}
      {!unfinished && !canRetry && !canRefund && (
        <p className="text-sm text-muted-foreground">Nothing to fix here.</p>
      )}
    </div>
  );
}
