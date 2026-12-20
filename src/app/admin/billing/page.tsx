import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ledgerEntryLabels } from "@config/billing";
import { getPlan, isPlanId } from "@config/pricing";
import { formatPrice, siteConfig } from "@config/site";
import { BillingAdminForms } from "@/components/admin/billing-admin-forms";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/server/admin";
import { getWorkspaceBilling, ownerEmails, searchWorkspaces } from "@/server/admin-billing";

// /admin/billing — the "manual" payment provider's desk: find a workspace, record a UPI
// payment for a plan or a top-up pack, give bonus credits, cancel a plan. Admin only (the
// person signed in with ADMIN_EMAIL); everyone else gets a 404.

export const metadata: Metadata = {
  title: `Billing admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = "/admin/billing";
const format = (credits: number) => credits.toLocaleString("en-IN");
const day = (value: string) =>
  new Date(value).toLocaleDateString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

async function WorkspacePanel({ workspaceId }: { workspaceId: string }) {
  const billing = await getWorkspaceBilling(workspaceId);
  if (!billing) return <p className="text-sm text-danger">This workspace doesn&apos;t exist.</p>;
  const { workspace, owners, balance, subscription, ledger, payments } = billing;
  const plan =
    subscription && isPlanId(subscription.plan_id) ? getPlan(subscription.plan_id) : null;

  return (
    <section aria-labelledby="workspace-title" className="space-y-6">
      <div className="rounded-2xl glass p-5">
        <h2 id="workspace-title" className="font-heading text-lg font-semibold">
          {workspace.name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {owners.join(", ") || "no owner"} · {workspace.slug} · {workspace.currency}
        </p>
        <p className="mt-3 text-sm">
          <strong className="tabular-nums">{format(balance)}</strong> credits ·{" "}
          {plan
            ? `${plan.name}, ${subscription?.status.replace("_", " ")}${subscription?.current_period_end ? ` until ${day(subscription.current_period_end)}` : ""}${subscription?.cancel_at_period_end ? " (cancelled)" : ""}`
            : "no plan (free trial)"}
        </p>
      </div>

      <BillingAdminForms
        workspaceId={workspace.id}
        currency={workspace.currency === "USD" ? "USD" : "INR"}
        hasPlan={Boolean(subscription)}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="mb-2 font-heading font-semibold">Latest credits</h3>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
            {ledger.length === 0 && <li className="px-4 py-3 text-muted-foreground">None yet.</li>}
            {ledger.map((row) => (
              <li key={row.id} className="flex justify-between gap-3 px-4 py-2">
                <span className="min-w-0">
                  {row.note ?? ledgerEntryLabels[row.type] ?? row.type}
                  <span className="block text-xs text-muted-foreground">
                    {day(row.created_at)}
                    {row.expires_at ? ` · valid until ${day(row.expires_at)}` : ""}
                  </span>
                </span>
                <span className="tabular-nums">
                  {row.amount > 0 ? "+" : "−"}
                  {format(Math.abs(row.amount))}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-2 font-heading font-semibold">Payments</h3>
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
            {payments.length === 0 && (
              <li className="px-4 py-3 text-muted-foreground">None yet.</li>
            )}
            {payments.map((payment) => (
              <li key={payment.id} className="px-4 py-2">
                {payment.description ?? `${format(payment.credits)} credits`}
                <span className="block text-xs text-muted-foreground">
                  {payment.paid_at ? day(payment.paid_at) : "unpaid"} ·{" "}
                  {formatPrice(
                    payment.amount_minor / 100,
                    payment.currency === "USD" ? "USD" : "INR",
                    2,
                  )}{" "}
                  · ref {payment.provider_payment_id}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

async function AdminBilling({
  searchParams,
}: {
  searchParams: PageProps<"/admin/billing">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const selected = typeof params.workspace === "string" ? params.workspace : null;
  const results = q ? await searchWorkspaces(q) : [];

  return (
    <div className="space-y-8">
      <form action={PATH} className="flex max-w-xl gap-2" role="search">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Owner email, workspace name or id"
          aria-label="Find a workspace"
        />
        <Button type="submit">
          <SearchIcon aria-hidden />
          Find
        </Button>
      </form>

      {q && (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
          {results.length === 0 && (
            <li className="px-4 py-3 text-muted-foreground">No workspace found.</li>
          )}
          {results.map((row) => (
            <li key={row.id}>
              <Link
                href={`${PATH}?${new URLSearchParams({ q, workspace: row.id })}`}
                className="block px-4 py-3 hover:bg-white/5"
                aria-current={row.id === selected ? "page" : undefined}
              >
                <span className="font-medium">{row.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {ownerEmails(row).join(", ") || "no owner"} · {row.slug}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {selected && <WorkspacePanel workspaceId={selected} />}
    </div>
  );
}

export default function AdminBillingPage({ searchParams }: PageProps<"/admin/billing">) {
  return (
    <PageContainer>
      <PageHeader
        title="Billing admin"
        description="Record UPI payments, top-ups and bonus credits by hand (no online payments yet)."
      />
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <AdminBilling searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
