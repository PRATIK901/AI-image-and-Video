"use client";

import { Loader2Icon, Trash2Icon } from "lucide-react";
import { useId, useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { accountDataContent } from "@config/account";
import { deleteMyAccount } from "@/app/(dashboard)/app/settings/actions";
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

const content = accountDataContent.delete;

/** "Delete account" in Settings: says what goes, asks for the email, then deletes. */
export function DeleteAccount({ email, keepsPayments }: { email: string; keepsPayments: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDeleting] = useTransition();
  const matches = typed.trim().toLowerCase() === email.trim().toLowerCase();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!matches) {
      setError(content.confirmMismatch);
      return;
    }
    setError(null);
    startDeleting(async () => {
      const result = await deleteMyAccount({ confirmEmail: typed }).catch(() => ({
        error: "Couldn't reach us. Check your connection and try again.",
      }));
      if ("error" in result) {
        setError(result.error);
        toast.error(result.error);
        return;
      }
      // a full page load: the session is gone, nothing of the app should stay on screen
      window.location.assign(result.href);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (deleting) return;
        setOpen(next);
        if (!next) {
          setTyped("");
          setError(null);
        }
      }}
    >
      <DialogTrigger render={<Button variant="destructive" />}>
        <Trash2Icon aria-hidden />
        {content.label}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{content.title}</DialogTitle>
            <DialogDescription>{content.downloadFirst}</DialogDescription>
          </DialogHeader>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
            {content.goes.map((line) => (
              <li key={line}>{line}</li>
            ))}
            {keepsPayments && <li>{content.keptForLaw}</li>}
          </ul>
          <div className="space-y-1.5">
            <label htmlFor={`${id}-email`} className="text-sm font-medium">
              {content.confirmLabel}
            </label>
            <Input
              id={`${id}-email`}
              type="email"
              autoComplete="off"
              inputMode="email"
              placeholder={email}
              value={typed}
              aria-invalid={error ? true : undefined}
              aria-describedby={`${id}-error`}
              onChange={(event) => setTyped(event.target.value)}
            />
            <p id={`${id}-error`} role="alert" className="text-sm text-destructive empty:hidden">
              {error}
            </p>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={deleting || !matches}>
              {deleting ? <Loader2Icon aria-hidden className="animate-spin" /> : null}
              {deleting ? "Deleting…" : content.button}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
