"use client";

import { Loader2Icon, MailIcon, MessageCircleIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { upgradeContact } from "@config/billing";
import { startCheckout } from "@/app/(dashboard)/app/billing/actions";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { CheckoutResult } from "@/server/billing/types";

type Item = Parameters<typeof startCheckout>[0];
type Contact = Extract<CheckoutResult, { kind: "contact" }>;

/**
 * "Upgrade" / "Buy" on the billing page. Asks the payment provider what to do: open its payment
 * page, or (no online payments yet) show how to contact us with the request written out.
 */
export function CheckoutButton({
  item,
  label,
  variant = "outline",
}: {
  item: Item;
  label: string;
  variant?: "default" | "outline";
}) {
  const [pending, startTransition] = useTransition();
  const [contact, setContact] = useState<Contact | null>(null);

  function buy() {
    startTransition(async () => {
      const result = await startCheckout(item);
      if ("error" in result) toast.error(result.error);
      else if (result.kind === "redirect") window.location.assign(result.url);
      else setContact(result);
    });
  }

  return (
    <>
      <Button className="w-full" variant={variant} onClick={buy} disabled={pending}>
        {pending && <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" />}
        {label}
      </Button>
      <Dialog open={contact !== null} onOpenChange={(open) => !open && setContact(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{contact?.title}</DialogTitle>
            <DialogDescription>{contact?.message}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 sm:grid-cols-2">
            {contact?.whatsappUrl && (
              <Button
                nativeButton={false}
                render={<a href={contact.whatsappUrl} target="_blank" rel="noopener noreferrer" />}
              >
                <MessageCircleIcon aria-hidden />
                {upgradeContact.whatsappLabel}
              </Button>
            )}
            {contact && (
              <Button
                variant={contact.whatsappUrl ? "outline" : "default"}
                nativeButton={false}
                render={<a href={contact.emailUrl} />}
              >
                <MailIcon aria-hidden />
                {upgradeContact.emailLabel}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
