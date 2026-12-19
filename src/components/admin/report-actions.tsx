"use client";

import { CheckIcon, EyeIcon, LinkIcon, RotateCcwIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { adminStopSharing, adminUpdateReport } from "@/app/admin/reports/actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAdminAction } from "@/components/admin/use-admin-action";

// What the admin can do with one report on /admin/reports: review, resolve or dismiss it (with
// a note on what was decided), reopen it, and turn the reported public link off.

export function ReportActions({
  reportId,
  status,
  linkLive,
  note: savedNote,
}: {
  reportId: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  linkLive: boolean;
  note: string | null;
}) {
  const { pending, run } = useAdminAction();
  const [note, setNote] = useState(savedNote ?? "");
  const closed = status === "resolved" || status === "dismissed";
  const save = (next: typeof status) =>
    run(() => adminUpdateReport({ reportId, status: next, note }));

  return (
    <div className="space-y-2">
      {!closed && (
        <Textarea
          aria-label="What you decided (kept with the report)"
          placeholder="What you decided, e.g. Removed the link: health claim"
          maxLength={1000}
          rows={2}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {linkLive && (
          <Button
            size="sm"
            variant="destructive"
            disabled={pending}
            onClick={() => {
              if (
                window.confirm("Turn this public link off? The ad stays in the customer's library.")
              ) {
                run(() => adminStopSharing(reportId));
              }
            }}
          >
            <LinkIcon aria-hidden />
            Turn the link off
          </Button>
        )}
        {status === "open" && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => save("reviewing")}>
            <EyeIcon aria-hidden />
            I&apos;m on it
          </Button>
        )}
        {!closed && (
          <>
            <Button size="sm" variant="outline" disabled={pending} onClick={() => save("resolved")}>
              <CheckIcon aria-hidden />
              Resolve
            </Button>
            <Button size="sm" variant="ghost" disabled={pending} onClick={() => save("dismissed")}>
              <XIcon aria-hidden />
              Dismiss
            </Button>
          </>
        )}
        {closed && (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => save("open")}>
            <RotateCcwIcon aria-hidden />
            Reopen
          </Button>
        )}
      </div>
    </div>
  );
}
