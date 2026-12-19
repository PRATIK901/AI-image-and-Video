"use client";

import {
  CopyIcon,
  Link2Icon,
  Link2OffIcon,
  LoaderCircleIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  duplicate,
  remove,
  rename,
  shareLink,
  stopSharing,
} from "@/app/(dashboard)/app/ads/[adId]/actions";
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

// The ad as a whole, on /app/ads/<id>: copy its public view-only link (/v/<id>, or stop
// sharing), rename it, duplicate it into a new draft (opens the create-ad wizard) and delete
// it with all its files.

const NAME_MAX = 120;

function ShareButton({ projectId, initialUrl }: { projectId: string; initialUrl: string | null }) {
  const id = useId();
  const [url, setUrl] = useState(initialUrl);
  // shown when the browser won't let us copy (the user copies it from the box)
  const [manual, setManual] = useState(false);
  const [pending, startTransition] = useTransition();

  function copy() {
    startTransition(async () => {
      const result = await shareLink(projectId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setUrl(result.url);
      try {
        await navigator.clipboard.writeText(result.url);
        toast.success("Share link copied. Anyone with it can watch this ad.");
        setManual(false);
      } catch {
        setManual(true);
      }
    });
  }

  function stop() {
    startTransition(async () => {
      const result = await stopSharing(projectId);
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      setUrl(null);
      setManual(false);
      toast.success("Sharing is off. The old link no longer works.");
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" onClick={copy} disabled={pending}>
        {pending ? (
          <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
        ) : (
          <Link2Icon aria-hidden />
        )}
        Copy share link
      </Button>
      {url && (
        <Button size="sm" variant="ghost" onClick={stop} disabled={pending}>
          <Link2OffIcon aria-hidden />
          Stop sharing
        </Button>
      )}
      {url && manual && (
        <div className="w-full">
          <label htmlFor={`${id}-url`} className="text-xs text-muted-foreground">
            Copy this link:
          </label>
          <Input
            id={`${id}-url`}
            readOnly
            value={url}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      )}
    </div>
  );
}

function RenameButton({ projectId, name }: { projectId: string; name: string }) {
  const id = useId();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await rename(projectId, value);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      setOpen(false);
      toast.success("Ad renamed.");
      router.refresh();
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setValue(name);
          setError(null);
        }
      }}
    >
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <PencilIcon aria-hidden />
        Rename
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={save} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Rename ad</DialogTitle>
            <DialogDescription>Only your team sees this name.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <label htmlFor={`${id}-name`} className="text-sm font-medium">
              Name
            </label>
            <Input
              id={`${id}-name`}
              value={value}
              maxLength={NAME_MAX}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => setValue(event.target.value)}
            />
            {error && (
              <p id={`${id}-error`} role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending || !value.trim()}>
              {pending && (
                <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
              )}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DuplicateButton({ projectId }: { projectId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          // on success the action opens the wizard; it only comes back with a problem
          const result = await duplicate(projectId);
          if (result?.error) toast.error(result.error);
        })
      }
    >
      {pending ? (
        <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
      ) : (
        <CopyIcon aria-hidden />
      )}
      Duplicate
    </Button>
  );
}

function DeleteButton({ projectId, versions }: { projectId: string; versions: number }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError(null);
    startTransition(async () => {
      // on success the action goes back to the library
      const result = await remove(projectId);
      if (result?.error) setError(result.error);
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
      <DialogTrigger render={<Button size="sm" variant="outline" />}>
        <Trash2Icon aria-hidden />
        Delete
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this ad?</DialogTitle>
          <DialogDescription>
            This deletes the ad, its {versions} version{versions === 1 ? "" : "s"} and every video
            file, and turns off its share link. It can&apos;t be undone. Credits already spent
            aren&apos;t refunded.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending && (
              <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
            )}
            Delete ad
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AdActions({
  projectId,
  name,
  shareUrl,
  versions,
}: {
  projectId: string;
  name: string;
  /** The public link when the ad is shared, else null. */
  shareUrl: string | null;
  versions: number;
}) {
  return (
    <div className="flex flex-wrap items-start gap-2">
      <ShareButton projectId={projectId} initialUrl={shareUrl} />
      <RenameButton projectId={projectId} name={name} />
      <DuplicateButton projectId={projectId} />
      <DeleteButton projectId={projectId} versions={versions} />
    </div>
  );
}
