"use client";

import { BanIcon, RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { suspendReasons } from "@config/admin";
import { adminSuspendUser, adminUnsuspendUser } from "@/app/admin/users/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminSelectClass } from "@/components/admin/select-class";
import { useAdminAction } from "@/components/admin/use-admin-action";

// Suspend / unsuspend one person on /admin/users. Suspending blocks their sign-in and every
// page of the app (they see the "account suspended" page).

export function SuspendControls({
  userId,
  suspended,
  isAdmin,
}: {
  userId: string;
  suspended: boolean;
  isAdmin: boolean;
}) {
  const { pending, run } = useAdminAction();
  const [reason, setReason] = useState<(typeof suspendReasons)[number]>(suspendReasons[0]);
  const [note, setNote] = useState("");

  if (isAdmin) {
    return (
      <p className="text-sm text-muted-foreground">
        Admins can&apos;t be suspended (take them out of ADMIN_EMAILS first).
      </p>
    );
  }
  if (suspended) {
    return (
      <Button
        variant="outline"
        disabled={pending}
        onClick={() => run(() => adminUnsuspendUser(userId))}
      >
        <RotateCcwIcon aria-hidden />
        Lift the suspension
      </Button>
    );
  }
  return (
    <form
      className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!window.confirm("Suspend this person? They can't sign in until you lift it.")) return;
        run(
          () => adminSuspendUser({ userId, reason, note }),
          () => setNote(""),
        );
      }}
    >
      <select
        aria-label="Reason"
        className={adminSelectClass}
        value={reason}
        onChange={(event) => setReason(event.target.value as (typeof suspendReasons)[number])}
      >
        {suspendReasons.map((item) => (
          <option key={item}>{item}</option>
        ))}
      </select>
      <Input
        aria-label="Note for the audit log (optional)"
        placeholder="Note for the audit log (optional)"
        maxLength={300}
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
      <Button type="submit" variant="destructive" disabled={pending}>
        <BanIcon aria-hidden />
        Suspend
      </Button>
    </form>
  );
}
