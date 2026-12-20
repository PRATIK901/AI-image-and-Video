import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { adminConfig, adminHref } from "@config/admin";
import { siteConfig } from "@config/site";
import { AuditList } from "@/components/admin/audit-list";
import { Pager } from "@/components/admin/pager";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { readPage } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/admin";
import { auditKinds, isAuditKind, listAuditLog } from "@/server/admin-audit";

// /admin/audit — the audit log: every admin action (who, what, before / after), blocked
// content, credit changes and payments. Rows can't be changed or deleted. Filters: kind,
// ?workspace=<id>, ?actor=<person id>. Admin only (ADMIN_EMAILS).

export const metadata: Metadata = {
  title: `Audit log · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = adminHref("audit");

async function Audit({
  searchParams,
}: {
  searchParams: PageProps<"/admin/audit">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const kind = isAuditKind(params.kind) ? params.kind : "admin";
  const uuid = (value: unknown) =>
    typeof value === "string" && z.uuid().safeParse(value).success ? value : undefined;
  const workspace = uuid(params.workspace);
  const actor = uuid(params.actor);
  const page = readPage(params.page);
  const log = await listAuditLog({
    kind,
    page,
    pageSize: adminConfig.pageSize,
    workspaceId: workspace,
    actorId: actor,
  });

  return (
    <div className="space-y-4">
      <nav aria-label="Kinds" className="flex flex-wrap gap-2">
        {Object.entries(auditKinds).map(([id, item]) => (
          <Link
            key={id}
            href={adminHref("audit", { kind: id, workspace, actor })}
            aria-current={id === kind ? "page" : undefined}
            className={cn(
              "inline-flex items-center rounded-full border border-border px-3 py-1 text-sm text-muted-foreground hover:bg-white/5 touch:min-h-11 touch:min-w-11 touch:justify-center",
              id === kind && "bg-white/10 text-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
        {(workspace || actor) && (
          <Link
            href={adminHref("audit", { kind })}
            className="inline-flex items-center px-2 py-1 text-sm text-muted-foreground underline underline-offset-4 touch:min-h-11"
          >
            Filtered to one {workspace ? "workspace" : "person"} · show all
          </Link>
        )}
      </nav>
      <AuditList rows={log.rows} />
      <Pager path={PATH} params={{ kind, workspace, actor }} page={page} hasMore={log.hasMore} />
    </div>
  );
}

export default function AdminAuditPage({ searchParams }: PageProps<"/admin/audit">) {
  return (
    <PageContainer>
      <PageHeader
        title="Audit log"
        description="Who did what, and when. Nothing here can be changed or deleted."
      />
      <Suspense fallback={<ListSkeleton rows={8} />}>
        <Audit searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
