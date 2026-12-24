"use client";

import { LoaderCircleIcon, TicketIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { redeemInviteAction } from "@/app/(dashboard)/app/beta-actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** "Have an invite code?" on /app/billing (prefilled from an /invite/<code> link). */
export function RedeemInvite({ initialCode }: { initialCode: string }) {
  const [code, setCode] = useState(initialCode);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await redeemInviteAction(code);
          if ("error" in result) toast.error(result.error);
          else toast.success(result.ok);
        });
      }}
    >
      <Input
        aria-label="Invite code"
        placeholder="e.g. BETA-DIWALI"
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={32}
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
        className="max-w-xs flex-1 uppercase"
      />
      <Button type="submit" disabled={pending || code.trim().length < 4}>
        {pending ? (
          <LoaderCircleIcon aria-hidden className="animate-spin" />
        ) : (
          <TicketIcon aria-hidden />
        )}
        Redeem
      </Button>
    </form>
  );
}
