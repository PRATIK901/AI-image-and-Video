"use client";

import { FlagIcon, LoaderCircleIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { reportLimits, reportReasons, type ReportReasonId } from "@config/safety";
import { reportAd } from "@/app/v/[shareId]/actions";
import { nativeSelectClass } from "@/components/dashboard/form-parts";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

// "Report this ad" on the public share page (/v/<share id>): reason, which version, details and
// the reporter's email. Saved by reportAd() → reports table + an email to the admin.

export function ReportAdDialog({
  shareId,
  versions,
}: {
  shareId: string;
  versions: { id: string; label: string }[];
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<ReportReasonId>(reportReasons[0].id);
  const [variantId, setVariantId] = useState("");
  const [details, setDetails] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await reportAd({
        shareId,
        variantId: variantId || null,
        reason,
        details,
        email,
        website,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setOpen(false);
      setDetails("");
      toast.success("Thanks for the report. We'll review this ad.");
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="ghost" />}>
        <FlagIcon aria-hidden />
        Report this ad
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={send} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Report this ad</DialogTitle>
            <DialogDescription>
              Tell us what&apos;s wrong. Our team reviews every report; the brand doesn&apos;t see
              who sent it.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <label htmlFor={`${id}-reason`} className="text-sm font-medium">
              What&apos;s the problem?
            </label>
            <select
              id={`${id}-reason`}
              value={reason}
              onChange={(event) => setReason(event.target.value as ReportReasonId)}
              className={nativeSelectClass}
            >
              {reportReasons.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          {versions.length > 1 && (
            <div className="space-y-1.5">
              <label htmlFor={`${id}-version`} className="text-sm font-medium">
                Which version?
              </label>
              <select
                id={`${id}-version`}
                value={variantId}
                onChange={(event) => setVariantId(event.target.value)}
                className={nativeSelectClass}
              >
                <option value="">Not sure / all of them</option>
                {versions.map((version) => (
                  <option key={version.id} value={version.id}>
                    {version.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor={`${id}-details`} className="text-sm font-medium">
              Details <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id={`${id}-details`}
              value={details}
              maxLength={reportLimits.detailsChars}
              rows={3}
              onChange={(event) => setDetails(event.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor={`${id}-email`} className="text-sm font-medium">
              Your email
            </label>
            <Input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              required
              value={email}
              maxLength={320}
              onChange={(event) => setEmail(event.target.value)}
              aria-describedby={`${id}-email-hint`}
            />
            <p id={`${id}-email-hint`} className="text-xs text-muted-foreground">
              Only used to follow up on this report.
            </p>
          </div>

          {/* trap for bots: hidden from people and screen readers */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            className="hidden"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !email.trim()}>
              {pending && (
                <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
              )}
              Send report
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
