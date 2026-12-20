"use client";

import { LoaderCircleIcon, PlusIcon, StarIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { appHref, brandKitHref } from "@config/app";
import {
  createBrandKit,
  deleteBrandKit,
  setDefaultBrandKit,
} from "@/app/(dashboard)/app/brand-kit/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { removeOptimistically } from "@/lib/optimistic-removals";

// Buttons that act on whole brand kits; each one says how it went in a toast.

const Spinner = () => (
  <LoaderCircleIcon aria-hidden className="animate-spin motion-reduce:animate-none" />
);

/** Makes a new kit and opens it. */
export function NewBrandKitButton({
  disabled,
  variant = "outline",
  label = "New brand kit",
}: {
  disabled?: boolean;
  variant?: "outline" | "default";
  label?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled || pending}
      onClick={() =>
        startTransition(async () => {
          const result = await createBrandKit();
          if ("error" in result) {
            toast.error(result.error);
            return;
          }
          toast.success("Brand kit created. Add your logo and colours.");
          router.push(result.href);
        })
      }
    >
      {pending ? <Spinner /> : <PlusIcon aria-hidden />}
      {label}
    </Button>
  );
}

/** "Make default" and "Delete" for the kit being edited. */
export function BrandKitActions({
  kitId,
  kitName,
  isDefault,
  nextKitId,
}: {
  kitId: string;
  kitName: string;
  isDefault: boolean;
  /** The kit to show after deleting this one; null = this is the last one. */
  nextKitId: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function makeDefault() {
    startTransition(async () => {
      const result = await setDefaultBrandKit(kitId);
      if (result?.error) toast.error(result.error);
      else toast.success(`${kitName} is now your default brand kit.`);
    });
  }

  // Optimistic: the next kit opens at once and this one's tab is gone; it comes back if the
  // delete fails. The last kit has no next one, so its page waits for the answer.
  async function confirmDelete() {
    setConfirmOpen(false);
    if (nextKitId) router.push(brandKitHref(nextKitId));
    const result = await removeOptimistically(kitId, () => deleteBrandKit(kitId));
    if ("error" in result) {
      toast.error(`“${kitName}” wasn't deleted. ${result.error}`);
      return;
    }
    toast.success(`“${kitName}” deleted.`);
    if (nextKitId) router.refresh();
    else router.push(appHref("brandKit"));
  }

  return (
    <div className="flex flex-wrap gap-2">
      {!isDefault && (
        <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={makeDefault}>
          <StarIcon aria-hidden />
          Make default
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => setConfirmOpen(true)}
      >
        <Trash2Icon aria-hidden />
        Delete
      </Button>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{kitName}”?</DialogTitle>
            <DialogDescription>
              Its logos and settings are deleted. Ads you already made keep their look.
              {isDefault && " Your oldest other kit becomes the default."}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete brand kit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
