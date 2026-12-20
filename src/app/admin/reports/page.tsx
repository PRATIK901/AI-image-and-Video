import { ExternalLinkIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminConfig, adminHref } from "@config/admin";
import { reportReasons } from "@config/safety";
import { siteConfig } from "@config/site";
import { AuditList } from "@/components/admin/audit-list";
import { Pager } from "@/components/admin/pager";
import { ReportActions } from "@/components/admin/report-actions";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { adminDateTime, readPage } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/admin";
import { listAuditLog } from "@/server/admin-audit";
import {
  isReportFilter,
  listReports,
  reportFilters,
  type AdminReport,
} from "@/server/admin-reports";

// /admin/reports — "Report this ad" reports from public share pages (review, resolve, dismiss,
// turn the link off) and, under "Blocked content", every text or picture our safety checks
// stopped (moderation.* rows of the audit log). Admin only (ADMIN_EMAILS).

export const metadata: Metadata = {
  title: `Reports · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = adminHref("reports");
const reasonLabel = (id: string) => reportReasons.find((reason) => reason.id === id)?.label ?? id;
const statusVariant = {
  open: "destructive",
  reviewing: "fast",
  resolved: "new",
  dismissed: "secondary",
} as const;

function ReportCard({ report }: { report: AdminReport }) {
  return (
    <li className="space-y-3 rounded-2xl glass p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{reasonLabel(report.reason)}</span>
        <Badge variant={statusVariant[report.status]}>{report.status}</Badge>
        <span className="text-xs text-muted-foreground">{adminDateTime(report.created_at)}</span>
      </div>
      {report.details && <p className="text-sm whitespace-pre-line">{report.details}</p>}
      <p className="text-xs text-muted-foreground">
        From {report.reporter_email ?? "a signed-in user"}
        {report.workspace_id && (
          <>
            {" · about "}
            <Link
              href={adminHref("users", { workspace: report.workspace_id })}
              className="underline underline-offset-4"
            >
              {report.workspaces?.name ?? "a workspace"}
            </Link>
          </>
        )}
        {" · "}
        {report.liveProjectId && report.content_url ? (
          <a
            href={report.content_url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 underline underline-offset-4"
          >
            open the shared ad <ExternalLinkIcon aria-hidden className="size-3" />
          </a>
        ) : (
          "the link is off"
        )}
      </p>
      {report.resolution_note && (
        <p className="text-sm">
          <span className="text-muted-foreground">Decision: </span>
          {report.resolution_note}
          {report.resolver?.email && (
            <span className="text-xs text-muted-foreground">
              {" "}
              — {report.resolver.email}
              {report.resolved_at ? `, ${adminDateTime(report.resolved_at)}` : ""}
            </span>
          )}
        </p>
      )}
      <ReportActions
        reportId={report.id}
        status={report.status}
        linkLive={Boolean(report.liveProjectId)}
        note={report.resolution_note}
      />
    </li>
  );
}

async function Reports({
  searchParams,
}: {
  searchParams: PageProps<"/admin/reports">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const tab = params.tab === "moderation" ? "moderation" : "reports";
  const filter = isReportFilter(params.filter) ? params.filter : "open";
  const page = readPage(params.page);

  const tabs = (
    <nav aria-label="Sections" className="flex gap-2">
      {[
        { id: "reports", label: "Reports", href: PATH },
        {
          id: "moderation",
          label: "Blocked content",
          href: adminHref("reports", { tab: "moderation" }),
        },
      ].map((item) => (
        <Link
          key={item.id}
          href={item.href}
          aria-current={item.id === tab ? "page" : undefined}
          className={cn(
            "inline-flex items-center rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-white/5 touch:min-h-11",
            item.id === tab && "bg-white/10 text-foreground",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );

  if (tab === "moderation") {
    const log = await listAuditLog({ kind: "moderation", page, pageSize: adminConfig.pageSize });
    return (
      <div className="space-y-4">
        {tabs}
        <p className="text-sm text-muted-foreground">
          Texts and pictures our safety checks stopped. Look for people who keep trying: open their
          workspace and suspend the owner if needed.
        </p>
        <AuditList rows={log.rows} />
        <Pager path={PATH} params={{ tab }} page={page} hasMore={log.hasMore} />
      </div>
    );
  }

  const list = await listReports(filter, page);
  return (
    <div className="space-y-4">
      {tabs}
      <nav aria-label="Report filters" className="flex flex-wrap gap-2">
        {Object.entries(reportFilters).map(([id, item]) => (
          <Link
            key={id}
            href={adminHref("reports", { filter: id === "open" ? undefined : id })}
            aria-current={id === filter ? "page" : undefined}
            className={cn(
              "inline-flex items-center rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:bg-white/5 touch:min-h-11 touch:min-w-11 touch:justify-center",
              id === filter && "bg-white/10 text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      {list.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reports here.</p>
      ) : (
        <ul className="space-y-3">
          {list.rows.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </ul>
      )}
      <Pager
        path={PATH}
        params={{ filter: filter === "open" ? undefined : filter }}
        page={page}
        hasMore={list.hasMore}
      />
    </div>
  );
}

export default function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <PageContainer>
      <PageHeader
        title="Reports and moderation"
        description="Reported ads from public links, and everything our safety checks blocked."
      />
      <Suspense fallback={<ListSkeleton rows={5} />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
