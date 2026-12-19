"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { toast } from "sonner";
import { plans, topUpPacks, type PlanId, type TopUpPackId } from "@config/pricing";
import type { Currency } from "@config/site";
import {
  adminActivatePlan,
  adminAddTopUp,
  adminCancelPlan,
  adminGrantBonus,
  type AdminResult,
} from "@/app/admin/billing/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// The admin's forms for one workspace on /admin/billing: record a UPI payment for a plan or a
// top-up pack, give bonus credits, cancel the plan. Each asks the server and shows the answer.

const selectClass =
  "h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/60";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <div>
        <h3 className="font-heading font-semibold">{title}</h3>
        <p className="text-xs text-muted-foreground">{note}</p>
      </div>
      {children}
    </section>
  );
}

export function BillingAdminForms({
  workspaceId,
  currency: startCurrency,
  hasPlan,
}: {
  workspaceId: string;
  currency: Currency;
  hasPlan: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [currency, setCurrency] = useState<Currency>(startCurrency);
  const [planId, setPlanId] = useState<PlanId>(plans[0]!.id);
  const [packId, setPackId] = useState<TopUpPackId>(topUpPacks[0]!.id);

  function run(action: () => Promise<AdminResult>, form?: HTMLFormElement) {
    startTransition(async () => {
      const result = await action();
      if ("error" in result) {
        toast.error(result.error);
        return;
      }
      toast.success(result.ok);
      form?.reset();
      router.refresh();
    });
  }

  const value = (event: FormEvent<HTMLFormElement>, name: string) =>
    String(new FormData(event.currentTarget).get(name) ?? "");

  const plan = plans.find((item) => item.id === planId)!;
  const pack = topUpPacks.find((item) => item.id === packId)!;
  const currencyField = (
    <Field label="Currency paid">
      <select
        className={selectClass}
        value={currency}
        onChange={(event) => setCurrency(event.target.value as Currency)}
      >
        <option value="INR">INR (₹)</option>
        <option value="USD">USD ($)</option>
      </select>
    </Field>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        title="Plan paid (activate or renew)"
        note="Starts the plan, or adds the next month if it's renewed before the month ends. Adds the plan's credits (they last the month + 1)."
      >
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const input = {
              workspaceId,
              planId,
              currency,
              amountPaid: value(event, "amount"),
              reference: value(event, "reference"),
            };
            run(() => adminActivatePlan(input), form);
          }}
        >
          <Field label="Plan">
            <select
              className={selectClass}
              value={planId}
              onChange={(event) => setPlanId(event.target.value as PlanId)}
            >
              {plans.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.credits.toLocaleString("en-IN")} credits)
                </option>
              ))}
            </select>
          </Field>
          {currencyField}
          <Field label="Amount received">
            <Input
              name="amount"
              inputMode="decimal"
              key={`${planId}-${currency}`}
              defaultValue={plan.price[currency]}
              required
            />
          </Field>
          <Field label="UPI / bank reference (UTR)">
            <Input name="reference" required minLength={4} maxLength={120} />
          </Field>
          <Button type="submit" disabled={pending} className="sm:col-span-2">
            Record payment and activate
          </Button>
        </form>
      </Panel>

      <Panel
        title="Extra credits paid (top-up pack)"
        note="Adds the pack's credits; they last 12 months."
      >
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const input = {
              workspaceId,
              packId,
              currency,
              amountPaid: value(event, "amount"),
              reference: value(event, "reference"),
            };
            run(() => adminAddTopUp(input), form);
          }}
        >
          <Field label="Pack">
            <select
              className={selectClass}
              value={packId}
              onChange={(event) => setPackId(event.target.value as TopUpPackId)}
            >
              {topUpPacks.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.credits.toLocaleString("en-IN")} credits
                </option>
              ))}
            </select>
          </Field>
          {currencyField}
          <Field label="Amount received">
            <Input
              name="amount"
              inputMode="decimal"
              key={`${packId}-${currency}`}
              defaultValue={pack.price[currency]}
              required
            />
          </Field>
          <Field label="UPI / bank reference (UTR)">
            <Input name="reference" required minLength={4} maxLength={120} />
          </Field>
          <Button type="submit" disabled={pending} className="sm:col-span-2">
            Record payment and add credits
          </Button>
        </form>
      </Panel>

      <Panel
        title="Bonus credits / correction"
        note="Free credits (they never expire), or a negative number to take some away. The customer sees the note."
      >
        <form
          className="grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const input = {
              workspaceId,
              credits: value(event, "credits"),
              note: value(event, "note"),
            };
            run(() => adminGrantBonus(input), form);
          }}
        >
          <Field label="Credits">
            <Input name="credits" inputMode="numeric" required />
          </Field>
          <Field label="Note">
            <Input
              name="note"
              required
              minLength={3}
              maxLength={200}
              placeholder="Beta tester bonus"
            />
          </Field>
          <Button type="submit" disabled={pending} className="sm:col-span-2">
            Give credits
          </Button>
        </form>
      </Panel>

      <Panel title="Cancel plan" note="Credits already given keep their expiry dates.">
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={pending || !hasPlan}
            onClick={() => run(() => adminCancelPlan(workspaceId, false))}
          >
            End with its month
          </Button>
          <Button
            variant="outline"
            disabled={pending || !hasPlan}
            onClick={() => run(() => adminCancelPlan(workspaceId, true))}
          >
            End now
          </Button>
        </div>
      </Panel>
    </div>
  );
}
