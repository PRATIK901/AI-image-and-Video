"use client";

import { CaptionsIcon, LoaderCircleIcon } from "lucide-react";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import { captionEdits } from "@config/ad-style";
import { editCaptions } from "@/app/(dashboard)/app/ads/[adId]/actions";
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
import type { CaptionCue } from "@/lib/generation-inputs";

// "Edit captions" on a finished ad (/app/ads/<id>): one box per caption line, at the time it
// shows. Saving re-makes only the video with the new text (free: no AI, no credits), a few
// times per ad (config/ad-style.ts). An emptied line is left out of the video.

/** "12.3" → "0:12" */
const clock = (seconds: number) => {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

export function CaptionEditor({
  variantId,
  cues,
  rerendersUsed,
}: {
  variantId: string;
  cues: CaptionCue[];
  rerendersUsed: number;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState(() => cues.map((cue) => cue.text));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const left = Math.max(0, captionEdits.maxRerenders - rerendersUsed);
  const changed = lines.some((line, index) => line.trim() !== cues[index]?.text);

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await editCaptions(variantId, lines);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setOpen(false);
      toast.success("Captions saved. Your video is being made again — it takes about a minute.");
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // start from the captions in the current video each time
        if (next) {
          setLines(cues.map((cue) => cue.text));
          setError(null);
        }
      }}
    >
      <DialogTrigger
        render={<Button size="sm" variant="outline" disabled={left === 0} />}
        aria-describedby={left === 0 ? `${id}-limit` : undefined}
      >
        <CaptionsIcon aria-hidden />
        Edit captions
      </DialogTrigger>
      {left === 0 && (
        <p id={`${id}-limit`} className="text-xs text-muted-foreground">
          You&apos;ve used all {captionEdits.maxRerenders} caption edits for this ad.
        </p>
      )}
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit captions</DialogTitle>
          <DialogDescription>
            Fix a word or shorten a line: we put the video together again with your text, same
            timing, no credits. {left} of {captionEdits.maxRerenders} edits left for this ad. Leave
            a line empty to hide it.
          </DialogDescription>
        </DialogHeader>

        <ol className="space-y-2">
          {cues.map((cue, index) => (
            <li key={`${cue.start}-${index}`} className="flex items-center gap-3">
              <label
                htmlFor={`${id}-${index}`}
                className="w-11 shrink-0 text-xs text-muted-foreground tabular-nums"
              >
                <span className="sr-only">Caption at </span>
                {clock(cue.start)}
              </label>
              <Input
                id={`${id}-${index}`}
                value={lines[index] ?? ""}
                maxLength={captionEdits.maxLineChars}
                onChange={(event) =>
                  setLines((current) =>
                    current.map((line, at) => (at === index ? event.target.value : line)),
                  )
                }
              />
            </li>
          ))}
        </ol>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={save} disabled={pending || !changed}>
            {pending && (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            )}
            Save and re-make video
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
