"use client";

import { CheckIcon, RotateCcwIcon } from "lucide-react";
import { adminSetFeedbackStatus } from "@/app/admin/feedback/actions";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";

/** "Done" / "Back to read" on one feedback message in /admin/feedback. */
export function FeedbackActions({ id, status }: { id: string; status: "new" | "done" }) {
  const { pending, run } = useAdminAction();
  return status === "new" ? (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => run(() => adminSetFeedbackStatus({ id, status: "done" }))}
    >
      <CheckIcon aria-hidden />
      Done
    </Button>
  ) : (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => run(() => adminSetFeedbackStatus({ id, status: "new" }))}
    >
      <RotateCcwIcon aria-hidden />
      Back to read
    </Button>
  );
}
