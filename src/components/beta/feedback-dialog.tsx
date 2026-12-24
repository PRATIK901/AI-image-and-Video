"use client";

import { LoaderCircleIcon, SendIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { feedbackConfig } from "@config/beta";
import { sendFeedbackAction } from "@/app/(dashboard)/app/beta-actions";
import { Uploader } from "@/components/dashboard/uploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

// "Send feedback" (account menu): a message and an optional screenshot. Saved in the database
// and emailed to the team (src/server/feedback.ts). The page it was sent from goes with it.

export function FeedbackDialog({
  open,
  onOpenChange,
  workspaceId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
}) {
  const [message, setMessage] = useState("");
  const [screenshotKey, setScreenshotKey] = useState<string | null>(null);
  // a new Uploader after each send (forgets the last screenshot)
  const [round, setRound] = useState(0);
  const [pending, startTransition] = useTransition();

  function send() {
    startTransition(async () => {
      const result = await sendFeedbackAction({
        message,
        page: window.location.pathname,
        screenshotKey,
      });
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(feedbackConfig.sent);
      setMessage("");
      setScreenshotKey(null);
      setRound((value) => value + 1);
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{feedbackConfig.title}</DialogTitle>
          <DialogDescription>{feedbackConfig.description}</DialogDescription>
        </DialogHeader>
        <form
          id="feedback-form"
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Your message</span>
            <Textarea
              required
              minLength={3}
              maxLength={feedbackConfig.messageMax}
              rows={5}
              placeholder={feedbackConfig.placeholder}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
            <span className="block text-right text-xs text-muted-foreground">
              {message.length}/{feedbackConfig.messageMax}
            </span>
          </label>
          <Uploader
            key={round}
            workspaceId={workspaceId}
            kind="feedbackScreenshot"
            title="Screenshot (optional)"
            onUploaded={(file) => setScreenshotKey(file.key)}
            onRemoved={() => setScreenshotKey(null)}
          />
        </form>
        <DialogFooter>
          <Button
            type="submit"
            form="feedback-form"
            disabled={pending || message.trim().length < 3}
          >
            {pending ? (
              <LoaderCircleIcon aria-hidden className="animate-spin" />
            ) : (
              <SendIcon aria-hidden />
            )}
            Send feedback
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
