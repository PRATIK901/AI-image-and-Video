import { SearchIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminConfig, adminHref } from "@config/admin";
import { ledgerEntryLabels } from "@config/billing";
import { getPlan, isPlanId } from "@config/pricing";
import { siteConfig } from "@config/site";
import { BillingAdminForms } from "@/components/admin/billing-admin-forms";
import { Pager } from "@/components/admin/pager";
import { DeleteAccountControls } from "@/components/admin/delete-account-controls";
import { SuspendControls } from "@/components/admin/suspend-controls";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminDate, adminDateTime, adminNumber, readPage } from "@/lib/admin-format";
import { requireAdmin } from "@/server/admin";
import { ownerEmails, searchWorkspaces } from "@/server/admin-billing";
import { getPerson, getWorkspaceDetail, newestPeople, searchPeople } from "@/server/admin-users";

// /admin/users — find people and workspaces. ?user=<id>: one person (suspend / unsuspend, their
// workspaces). ?workspace=<id>: one workspace (balance, plan, credits ± with a note, plan set
// by hand, full credit history). Admin only (ADMIN_EMAILS).

export const metadata: Metadata = {
  title: `Users · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = adminHref("users");
const panel = "rounded-2xl border border-border bg-surface";

async function PersonPanel({ userId }: { userId: string }) {
  const found = await getPerson(userId);
  if (!found) return <p className="text-sm text-danger">This person doesn&apos;t exist.</p>;
  const { person, isAdmin, lastSignInAt, provider, workspaces } = found;
  return (
    <section aria-labelledby="person-title" className="space-y-4">
      <div className="space-y-3 rounded-2xl glass p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="person-title" className="font-heading text-lg font-semibold">
            {person.email ?? "No email"}
          </h2>
          {isAdmin && <Badge variant="hd">Admin</Badge>}
          {person.suspended_at && <Badge variant="destructive">Suspended</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          {person.full_name || "No name"} · joined {adminDate(person.created_at)} ·{" "}
          {person.onboarded_at ? "onboarded" : "not onboarded yet"} · last sign-in{" "}
          {lastSignInAt ? adminDateTime(lastSignInAt) : "never"}
          {provider ? ` (${provider})` : ""}
        </p>
        <p className="text-xs break-all text-muted-foreground">{person.id}</p>
        {person.suspended_at && (
          <p className="text-sm">
            Suspended {adminDateTime(person.suspended_at)}: {person.suspended_reason}
          </p>
        )}
        <SuspendControls
          userId={person.id}
          suspended={Boolean(person.suspended_at)}
          isAdmin={isAdmin}
        />
        <DeleteAccountControls userId={person.id} isAdmin={isAdmin} />
      </div>
      <div>
        <h3 className="mb-2 font-heading font-semibold">Workspaces</h3>
        <ul className={`divide-y divide-border text-sm ${panel}`}>
          {workspaces.length === 0 && <li className="px-4 py-3 text-muted-foreground">None.</li>}
          {workspaces.map((workspace) => (
            <li key={workspace.id}>
              <Link
                href={adminHref("users", { workspace: workspace.id })}
                className="flex justify-between gap-3 px-4 py-3 hover:bg-white/5"
              >
                <span>
                  {workspace.name}
                  <span className="block text-xs text-muted-foreground">{workspace.role}</span>
                </span>
                <span className="tabular-nums">{adminNumber(workspace.balance)} credits</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <Link
        href={adminHref("audit", { kind: "all", actor: person.id })}
        className="text-sm text-muted-foreground underline underline-offset-4"
      >
        What they did (audit log)
      </Link>
    </section>
  );
}

async function WorkspacePanel({ workspaceId, page }: { workspaceId: string; page: number }) {
  const detail = await getWorkspaceDetail(workspaceId, page, adminConfig.pageSize);
  if (!detail) return <p className="text-sm text-danger">This workspace doesn&apos;t exist.</p>;
  const { workspace, balance, subscription, members, jobCount, history, hasMore } = detail;
  const plan =
    subscription && isPlanId(subscription.plan_id) ? getPlan(subscription.plan_id) : null;

  return (
    <section aria-labelledby="workspace-title" className="space-y-6">
      <div className="rounded-2xl glass p-5">
        <h2 id="workspace-title" className="font-heading text-lg font-semibold">
          {workspace.name}
        </h2>
        <p className="text-sm text-muted-foreground">
          {workspace.slug} · {workspace.currency} · made {adminDate(workspace.created_at)}
        </p>
        <p className="mt-3 text-sm">
          <strong className="tabular-nums">{adminNumber(balance)}</strong> credits ·{" "}
          {plan
            ? `${plan.name}, ${subscription?.status.replace("_", " ")}${subscription?.current_period_end ? ` until ${adminDate(subscription.current_period_end)}` : ""}${subscription?.cancel_at_period_end ? " (cancelled)" : ""}`
            : "no plan (free trial)"}{" "}
          ·{" "}
          <Link
            href={adminHref("jobs", { workspace: workspace.id })}
            className="underline underline-offset-4"
          >
            {adminNumber(jobCount)} jobs
          </Link>
        </p>
        <ul className="mt-3 flex flex-wrap gap-2 text-xs">
          {members.map((member) => (
            <li key={member.id}>
              <Link
                href={adminHref("users", { user: member.id })}
                className="inline-flex items-center rounded-full border border-border px-2.5 py-1 hover:bg-white/5 touch:min-h-11"
              >
                {member.email} · {member.role}
                {member.suspended_at ? " · suspended" : ""}
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-1 font-heading font-semibold">Credits and plan</h3>
        <p className="mb-3 text-sm text-muted-foreground">
          &quot;Bonus credits / correction&quot; adds credits (or removes them with a minus) with a
          note the customer sees. &quot;Record a plan payment&quot; sets the plan by hand (amount 0
          for a free plan).
        </p>
        <BillingAdminForms
          workspaceId={workspace.id}
          currency={workspace.currency === "USD" ? "USD" : "INR"}
          hasPlan={Boolean(subscription)}
        />
      </div>

      <div>
        <h3 className="mb-2 font-heading font-semibold">Credit history</h3>
        <div className={`overflow-x-auto ${panel}`}>
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">
                  When
                </th>
                <th scope="col" className="px-4 py-2 font-medium">
                  What
                </th>
                <th scope="col" className="px-4 py-2 text-right font-medium">
                  Credits
                </th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-3 text-muted-foreground">
                    None yet.
                  </td>
                </tr>
              )}
              {history.map((row) => (
                <tr key={row.id} className="border-t border-border align-top">
                  <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">
                    {adminDateTime(row.created_at)}
                  </td>
                  <td className="px-4 py-2">
                    {ledgerEntryLabels[row.type] ?? row.type}
                    {row.note && <span className="block text-xs">{row.note}</span>}
                    <span className="block text-xs text-muted-foreground">
                      {row.actor?.email ? `by ${row.actor.email}` : ""}
                      {row.expires_at ? ` valid until ${adminDate(row.expires_at)}` : ""}
                      {row.job_id && (
                        <>
                          {" "}
                          <Link
                            href={adminHref("jobs", { job: row.job_id })}
                            className="underline underline-offset-4"
                          >
                            job
                          </Link>
                        </>
                      )}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {row.amount > 0 ? "+" : "−"}
                    {adminNumber(Math.abs(row.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager path={PATH} params={{ workspace: workspace.id }} page={page} hasMore={hasMore} />
      </div>
    </section>
  );
}

async function Users({
  searchParams,
}: {
  searchParams: PageProps<"/admin/users">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const text = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const q = text("q");
  const user = text("user");
  const workspace = text("workspace");
  const page = readPage(params.page);

  if (user) return <PersonPanel userId={user} />;
  if (workspace) return <WorkspacePanel workspaceId={workspace} page={page} />;

  const [people, workspaces] = await Promise.all([
    q ? searchPeople(q) : newestPeople(),
    q ? searchWorkspaces(q) : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-6">
      <form action={PATH} className="flex max-w-xl gap-2" role="search">
        <Input
          name="q"
          defaultValue={q}
          placeholder="Email, name, workspace or id"
          aria-label="Find people and workspaces"
        />
        <Button type="submit">
          <SearchIcon aria-hidden />
          Find
        </Button>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 font-heading text-lg font-semibold">
            {q ? "People" : "Newest people"}
          </h2>
          <ul className={`divide-y divide-border text-sm ${panel}`}>
            {people.length === 0 && (
              <li className="px-4 py-3 text-muted-foreground">Nobody found.</li>
            )}
            {people.map((person) => (
              <li key={person.id}>
                <Link
                  href={adminHref("users", { user: person.id })}
                  className="block px-4 py-3 hover:bg-white/5"
                >
                  <span className="font-medium">{person.email ?? person.id}</span>
                  {person.suspended_at && (
                    <Badge variant="destructive" className="ml-2">
                      Suspended
                    </Badge>
                  )}
                  <span className="block text-xs text-muted-foreground">
                    {person.full_name || "No name"} · joined {adminDate(person.created_at)} ·{" "}
                    {person.workspace_members
                      .map((member) => member.workspaces?.name)
                      .filter(Boolean)
                      .join(", ") || "no workspace"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {q && (
          <div>
            <h2 className="mb-2 font-heading text-lg font-semibold">Workspaces</h2>
            <ul className={`divide-y divide-border text-sm ${panel}`}>
              {workspaces.length === 0 && (
                <li className="px-4 py-3 text-muted-foreground">No workspace found.</li>
              )}
              {workspaces.map((row) => (
                <li key={row.id}>
                  <Link
                    href={adminHref("users", { workspace: row.id })}
                    className="block px-4 py-3 hover:bg-white/5"
                  >
                    <span className="font-medium">{row.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {ownerEmails(row).join(", ") || "no owner"} · {row.slug}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  return (
    <PageContainer>
      <PageHeader
        title="Users and workspaces"
        description="Find anyone, see their credits, change credits or plan, suspend."
      />
      <Suspense fallback={<ListSkeleton rows={6} />}>
        <Users searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
