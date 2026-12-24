"use client";

import { CheckIcon, RotateCcwIcon } from "lucide-react";
import { adminSetFeedbackStatus } from "@/app/admin/feedback/actions";
import { adminSetContactStatus } from "@/app/admin/messages/actions";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";

const setters = {
  feedback: adminSetFeedbackStatus,
  contact: adminSetContactStatus,
};

/** "Done" / "Back to read" on one message in /admin/feedback or /admin/messages. */
export function FeedbackActions({
  id,
  status,
  kind = "feedback",
}: {
  id: string;
  status: "new" | "done";
  kind?: keyof typeof setters;
}) {
  const { pending, run } = useAdminAction();
  const setStatus = setters[kind];
  return status === "new" ? (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => run(() => setStatus({ id, status: "done" }))}
    >
      <CheckIcon aria-hidden />
      Done
    </Button>
  ) : (
    <Button
      size="sm"
      variant="ghost"
      disabled={pending}
      onClick={() => run(() => setStatus({ id, status: "new" }))}
    >
      <RotateCcwIcon aria-hidden />
      Back to read
    </Button>
  );
}
