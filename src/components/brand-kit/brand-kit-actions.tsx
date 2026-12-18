"use client";

import { LoaderCircleIcon, PlusIcon, StarIcon, Trash2Icon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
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

// Buttons that act on whole brand kits. Success redirects or refreshes the page (server side);
// problems show as a toast.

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
  const [pending, startTransition] = useTransition();
  return (
    <Button
      type="button"
      variant={variant}
      disabled={disabled || pending}
      onClick={() =>
        startTransition(async () => {
          const result = await createBrandKit();
          if (result?.error) toast.error(result.error);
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
}: {
  kitId: string;
  kitName: string;
  isDefault: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function run(action: () => Promise<{ error: string } | void>, done?: string) {
    startTransition(async () => {
      const result = await action();
      if (result?.error) toast.error(result.error);
      else if (done) toast.success(done);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {!isDefault && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() =>
            run(() => setDefaultBrandKit(kitId), `${kitName} is now your default brand kit.`)
          }
        >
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
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => run(() => deleteBrandKit(kitId))}
            >
              {pending && <Spinner />}
              Delete brand kit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
