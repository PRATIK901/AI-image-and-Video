"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminHref } from "@config/admin";
import { adminDeleteAccount } from "@/app/admin/users/actions";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// "Delete account" on /admin/users, for people who ask by email (DPDP erasure request). Same
// deletion as their own button in Settings; type their email to confirm.

export function DeleteAccountControls({ userId, isAdmin }: { userId: string; isAdmin: boolean }) {
  const router = useRouter();
  const { pending, run } = useAdminAction();
  const [email, setEmail] = useState("");
  if (isAdmin) return null;
  return (
    <form
      className="grid gap-2 sm:grid-cols-[1fr_auto]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!window.confirm("Delete this account and everything in it? This can't be undone.")) {
          return;
        }
        run(
          () => adminDeleteAccount({ userId, confirmEmail: email }),
          () => router.push(adminHref("users")),
        );
      }}
    >
      <Input
        type="email"
        autoComplete="off"
        aria-label="Their email, to confirm the deletion"
        placeholder="Their email, to confirm the deletion"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Button type="submit" variant="destructive" disabled={pending || !email.trim()}>
        <Trash2Icon aria-hidden />
        Delete account
      </Button>
    </form>
  );
}
