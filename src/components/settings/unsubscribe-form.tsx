"use client";

import { useState, useTransition } from "react";
import { emailPreferencesContent } from "@config/emails";
import { confirmUnsubscribe } from "@/app/(marketing)/email/unsubscribe/actions";
import { Button } from "@/components/ui/button";

/** The button of /email/unsubscribe, then the answer. */
export function UnsubscribeForm({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [answer, setAnswer] = useState<{ ok: boolean; message: string } | null>(null);

  if (answer?.ok) return <p role="status">{answer.message}</p>;
  return (
    <div className="space-y-3">
      <Button
        disabled={pending}
        onClick={() => startTransition(async () => setAnswer(await confirmUnsubscribe(token)))}
      >
        {emailPreferencesContent.unsubscribe.confirm}
      </Button>
      {answer && (
        <p role="alert" className="text-sm text-danger">
          {answer.message}
        </p>
      )}
    </div>
  );
}
