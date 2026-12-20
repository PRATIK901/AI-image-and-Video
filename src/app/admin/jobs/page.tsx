import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminConfig, adminHref } from "@config/admin";
import { siteConfig } from "@config/site";
import { JobActions } from "@/components/admin/job-actions";
import { Pager } from "@/components/admin/pager";
import { adminSelectClass } from "@/components/admin/select-class";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { adminDateTime, adminNumber, readPage } from "@/lib/admin-format";
import { Constants } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/admin";
import {
  getJob,
  isJobFilter,
  jobFilters,
  jobModels,
  listJobs,
  type AdminJob,
  type JobQuery,
} from "@/server/admin-jobs";

// /admin/jobs — every AI job, newest first, with filters (failed, stuck, running, done; kind,
// model, workspace). ?job=<id> opens one job: input, output, error, credit rows and the fixes
// (ask again, stop + refund, retry the ad, refund a finished job). Admin only (ADMIN_EMAILS).

export const metadata: Metadata = {
  title: `Jobs · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = adminHref("jobs");
const jobKinds = Constants.public.Enums.job_kind;

const statusVariant = {
  succeeded: "new",
  failed: "destructive",
  running: "fast",
  queued: "secondary",
} as const;

const usd = (value: number | null) => (value === null ? "—" : `$${Number(value).toFixed(4)}`);
const json = (value: unknown) => JSON.stringify(value, null, 2);

function JobPanel({ found }: { found: AdminJob }) {
  const { job, ledger } = found;
  const spent = ledger.some((row) => row.type === "commit");
  const givenBack = ledger.some((row) => row.type === "refund" || row.type === "grant");
  const held = ledger.find((row) => row.type === "reserve");
  return (
    <section aria-labelledby="job-title" className="space-y-4 rounded-2xl glass p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="job-title" className="font-heading text-lg font-semibold">
          {job.models?.name ?? "Job"} · {job.kind}
        </h2>
        <Badge variant={statusVariant[job.status]}>{job.status}</Badge>
        {job.waiting && <Badge variant="outline">waiting for an earlier step</Badge>}
      </div>
      <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="inline text-muted-foreground">Workspace: </dt>
          <dd className="inline">
            <Link
              href={adminHref("users", { workspace: job.workspace_id })}
              className="underline underline-offset-4"
            >
              {job.workspaces?.name ?? job.workspace_id}
            </Link>
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Step: </dt>
          <dd className="inline">{job.step ?? "—"}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Endpoint: </dt>
          <dd className="inline break-all">
            {job.provider} · {job.models?.endpoint_id}
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Provider request: </dt>
          <dd className="inline break-all">{job.provider_request_id ?? "not sent"}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Credits held: </dt>
          <dd className="inline tabular-nums">
            {adminNumber(Math.abs(held?.amount ?? 0))}
            {spent ? " (spent)" : ""}
            {givenBack ? " (given back)" : ""}
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Cost: </dt>
          <dd className="inline tabular-nums">
            {usd(job.cost_usd)} (estimate {usd(job.cost_estimate_usd)})
          </dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Made: </dt>
          <dd className="inline">{adminDateTime(job.created_at)}</dd>
        </div>
        <div>
          <dt className="inline text-muted-foreground">Ended: </dt>
          <dd className="inline">{job.finished_at ? adminDateTime(job.finished_at) : "—"}</dd>
        </div>
      </dl>
      {job.error && <p className="rounded-lg bg-danger/10 p-3 text-sm text-danger">{job.error}</p>}
      <JobActions
        jobId={job.id}
        status={job.status}
        canRetry={job.status === "failed" && Boolean(job.ad_variant_id)}
        canRefund={job.status === "succeeded" && spent && !givenBack && Boolean(held?.amount)}
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <details open>
          <summary className="cursor-pointer text-sm font-medium touch:py-3">Input</summary>
          <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-background p-3 text-xs">
            {json(job.input)}
          </pre>
        </details>
        <details open>
          <summary className="cursor-pointer text-sm font-medium touch:py-3">Output</summary>
          <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-background p-3 text-xs">
            {job.output ? json(job.output) : "No output."}
          </pre>
        </details>
      </div>
      {ledger.length > 0 && (
        <ul className="text-xs text-muted-foreground">
          {ledger.map((row) => (
            <li key={row.id}>
              {adminDateTime(row.created_at)} · {row.type} {row.amount > 0 ? "+" : ""}
              {row.amount}
              {row.note ? ` · ${row.note}` : ""}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

async function Jobs({ searchParams }: { searchParams: PageProps<"/admin/jobs">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const text = (key: string) => (typeof params[key] === "string" ? params[key] : "");
  const filter = isJobFilter(params.filter) ? params.filter : "all";
  const kind = jobKinds.find((item) => item === params.kind) ?? null;
  const query: JobQuery = {
    filter,
    kind,
    modelId: text("model") || null,
    workspaceId: text("workspace") || null,
    page: readPage(params.page),
  };
  const jobId = text("job");
  const [list, models, found] = await Promise.all([
    listJobs(query, new Date()),
    jobModels(),
    jobId ? getJob(jobId) : Promise.resolve(null),
  ]);
  const keep = {
    filter: filter === "all" ? undefined : filter,
    kind: kind ?? undefined,
    model: query.modelId ?? undefined,
    workspace: query.workspaceId ?? undefined,
  };

  return (
    <div className="space-y-6">
      {jobId && !found && <p className="text-sm text-danger">This job doesn&apos;t exist.</p>}
      {found && <JobPanel found={found} />}

      <nav aria-label="Job filters" className="flex flex-wrap gap-2">
        {Object.entries(jobFilters).map(([id, label]) => (
          <Link
            key={id}
            href={adminHref("jobs", { ...keep, filter: id === "all" ? undefined : id })}
            aria-current={id === filter ? "page" : undefined}
            className={cn(
              "inline-flex items-center rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:bg-white/5 touch:min-h-11 touch:min-w-11 touch:justify-center",
              id === filter && "bg-white/10 text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      <form action={PATH} className="flex flex-wrap items-end gap-2">
        {keep.filter && <input type="hidden" name="filter" value={keep.filter} />}
        {keep.workspace && <input type="hidden" name="workspace" value={keep.workspace} />}
        <select
          name="kind"
          defaultValue={kind ?? ""}
          aria-label="Kind"
          className={cn(adminSelectClass, "w-40")}
        >
          <option value="">Every kind</option>
          {jobKinds.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
        <select
          name="model"
          defaultValue={query.modelId ?? ""}
          aria-label="Model"
          className={cn(adminSelectClass, "w-64")}
        >
          <option value="">Every model</option>
          {models.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name} ({model.type})
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          Filter
        </Button>
        {keep.workspace && (
          <Link
            href={adminHref("jobs", { ...keep, workspace: undefined })}
            className="text-sm text-muted-foreground underline underline-offset-4"
          >
            One workspace only · show all
          </Link>
        )}
      </form>
      {filter === "stuck" && (
        <p className="text-sm text-muted-foreground">
          Stuck = sent to the provider more than {adminConfig.stuckAfterMinutes} minutes ago and not
          back. The job cron asks the provider every 5 minutes and stops jobs after 2 hours.
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 font-medium">
                Made
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Job
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Workspace
              </th>
              <th scope="col" className="px-4 py-2 font-medium">
                Status
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Credits
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Cost
              </th>
            </tr>
          </thead>
          <tbody>
            {list.rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-3 text-muted-foreground">
                  No jobs here.
                </td>
              </tr>
            )}
            {list.rows.map((job) => (
              <tr
                key={job.id}
                className={cn("border-t border-border align-top", job.id === jobId && "bg-white/5")}
              >
                <td className="px-4 py-2 whitespace-nowrap text-muted-foreground">
                  <Link
                    href={adminHref("jobs", { ...keep, job: job.id })}
                    className="underline underline-offset-4"
                  >
                    {adminDateTime(job.created_at)}
                  </Link>
                </td>
                <td className="px-4 py-2">
                  {job.models?.name ?? job.kind}
                  <span className="block text-xs text-muted-foreground">
                    {job.kind}
                    {job.step ? ` · ${job.step}` : ""}
                  </span>
                  {job.error && (
                    <span className="block max-w-sm truncate text-xs text-danger">{job.error}</span>
                  )}
                </td>
                <td className="px-4 py-2">{job.workspaces?.name ?? "—"}</td>
                <td className="px-4 py-2">
                  <Badge variant={statusVariant[job.status]}>{job.status}</Badge>
                </td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {adminNumber(job.credits_reserved)}
                </td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {usd(job.cost_usd ?? job.cost_estimate_usd)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager path={PATH} params={keep} page={query.page} hasMore={list.hasMore} />
    </div>
  );
}

export default function AdminJobsPage({ searchParams }: PageProps<"/admin/jobs">) {
  return (
    <PageContainer>
      <PageHeader
        title="Jobs"
        description="Every AI job: find failed or stuck ones and fix them."
      />
      <Suspense fallback={<ListSkeleton rows={8} />}>
        <Jobs searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
