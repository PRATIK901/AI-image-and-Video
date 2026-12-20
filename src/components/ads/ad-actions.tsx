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
import { appHref } from "@config/app";
import {
  duplicate,
  remove,
  rename,
  shareLink,
  stopSharing,
} from "@/app/(dashboard)/app/ads/[adId]/actions";
import { PageTitle } from "@/components/dashboard/page-header";
import { goBack } from "@/components/motion/page-transition";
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
import { removeOptimistically } from "@/lib/optimistic-removals";

// The ad as a whole, on /app/ads/<id>: copy its public view-only link (/v/<id>, or stop
// sharing), rename it, duplicate it into a new draft (opens the create-ad wizard) and delete
// it with all its files. Renaming and deleting show at once and are undone if they fail.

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

function RenameButton({ name, onRename }: { name: string; onRename: (name: string) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(name);

  function save(event: React.FormEvent) {
    event.preventDefault();
    setOpen(false);
    onRename(value);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setValue(name);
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
              onChange={(event) => setValue(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!value.trim()}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DuplicateButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await duplicate(projectId);
          if ("error" in result) {
            toast.error(result.error);
            return;
          }
          toast.success("Ad copied into a new draft. Change anything you like.");
          router.push(result.href);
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

function DeleteButton({
  projectId,
  name,
  versions,
}: {
  projectId: string;
  name: string;
  versions: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Optimistic: back to the library at once, where the ad is already gone. If the delete is
  // refused (part of it is still being made), it comes back with a message.
  async function confirm() {
    setOpen(false);
    router.push(appHref("ads"), { transitionTypes: goBack });
    const result = await removeOptimistically(projectId, () => remove(projectId));
    if ("error" in result) {
      toast.error(`“${name}” wasn't deleted. ${result.error}`);
    } else {
      toast.success(`“${name}” deleted.`);
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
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
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={confirm}>
            Delete ad
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The ad's name, a line about it and its buttons. A new name shows before it is saved. */
export function AdHeader({
  projectId,
  name: savedName,
  details,
  shareUrl,
  versions,
}: {
  projectId: string;
  name: string;
  /** "Hinglish · Bold pop captions · …" */
  details: string;
  /** The public link when the ad is shared, else null. */
  shareUrl: string | null;
  versions: number;
}) {
  const router = useRouter();
  const [name, setName] = useState(savedName);
  // A new server render brings the saved name.
  const [lastSaved, setLastSaved] = useState(savedName);
  if (savedName !== lastSaved) {
    setLastSaved(savedName);
    setName(savedName);
  }

  async function changeName(text: string) {
    const next = text.trim().replace(/\s+/g, " ");
    if (!next || next === name) return;
    const before = name;
    setName(next);
    const result = await rename(projectId, next).catch(() => ({
      error: "Check your connection and try again.",
    }));
    if ("error" in result) {
      setName(before);
      toast.error(`The name wasn't changed. ${result.error}`, {
        action: { label: "Try again", onClick: () => void changeName(next) },
      });
    } else {
      toast.success("Ad renamed.");
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      <div className="min-w-0">
        <PageTitle>{name}</PageTitle>
        <p className="mt-1 text-sm text-muted-foreground">{details}</p>
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <ShareButton projectId={projectId} initialUrl={shareUrl} />
        <RenameButton name={name} onRename={(next) => void changeName(next)} />
        <DuplicateButton projectId={projectId} />
        <DeleteButton projectId={projectId} name={name} versions={versions} />
      </div>
    </div>
  );
}
