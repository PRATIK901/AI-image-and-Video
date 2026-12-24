"use client";

import { PlusIcon } from "lucide-react";
import { bonusCredits } from "@config/pricing";
import { adminCreateInviteCode, adminSetInviteCodeActive } from "@/app/admin/invites/actions";
import { useAdminAction } from "@/components/admin/use-admin-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// /admin/invites: the "new invite code" form and the on / off button of each code.

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

export function NewInviteCodeForm() {
  const { pending, run } = useAdminAction();
  return (
    <form
      className="grid gap-3 rounded-2xl border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const data = new FormData(form);
        const value = (name: string) => String(data.get(name) ?? "");
        run(
          () =>
            adminCreateInviteCode({
              code: value("code"),
              credits: value("credits"),
              maxUses: value("maxUses"),
              expiresOn: value("expiresOn"),
              note: value("note"),
            }),
          () => form.reset(),
        );
      }}
    >
      <Field label="Code (capitals, digits, dashes)">
        <Input name="code" required minLength={4} maxLength={32} placeholder="BETA-DIWALI" />
      </Field>
      <Field label="Bonus credits">
        <Input
          name="credits"
          type="number"
          required
          min={1}
          max={bonusCredits.inviteMaxCredits}
          defaultValue={400}
        />
      </Field>
      <Field label="How many teams can use it">
        <Input name="maxUses" type="number" required min={1} max={100000} defaultValue={50} />
      </Field>
      <Field label="Last day (empty = no end)">
        <Input name="expiresOn" type="date" />
      </Field>
      <Field label="Note (only you see it)">
        <Input name="note" maxLength={200} placeholder="For the Instagram beta group" />
      </Field>
      <div className="sm:col-span-2 lg:col-span-5">
        <Button type="submit" disabled={pending}>
          <PlusIcon aria-hidden />
          Create invite code
        </Button>
      </div>
    </form>
  );
}

export function InviteCodeToggle({ id, active }: { id: string; active: boolean }) {
  const { pending, run } = useAdminAction();
  return (
    <Button
      size="sm"
      variant="outline"
      disabled={pending}
      onClick={() => run(() => adminSetInviteCodeActive({ id, active: !active }))}
    >
      {active ? "Turn off" : "Turn on"}
    </Button>
  );
}
