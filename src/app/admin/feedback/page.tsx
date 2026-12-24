import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { adminHref } from "@config/admin";
import { siteConfig } from "@config/site";
import { FeedbackActions } from "@/components/admin/feedback-actions";
import { Pager } from "@/components/admin/pager";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { adminDateTime, readPage } from "@/lib/admin-format";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/admin";
import {
  feedbackFilters,
  isFeedbackFilter,
  listFeedback,
  type AdminFeedback,
} from "@/server/feedback";

// /admin/feedback — messages from the in-app "Send feedback" form (each one is emailed to
// ADMIN_EMAIL too). Read them, open the screenshot, mark them done. Admin only.

export const metadata: Metadata = {
  title: `Feedback · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = adminHref("feedback");

function FeedbackCard({ item }: { item: AdminFeedback }) {
  return (
    <li className="space-y-3 rounded-2xl glass p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={item.status === "new" ? "new" : "secondary"}>
          {item.status === "new" ? "to read" : "done"}
        </Badge>
        <span>{adminDateTime(item.created_at)}</span>
        <span>·</span>
        <span className="break-all">{item.profiles?.email ?? "a deleted account"}</span>
        <span>·</span>
        <Link
          href={adminHref("users", { workspace: item.workspace_id })}
          className="underline underline-offset-4 touch:min-h-11"
        >
          {item.workspaces?.name ?? "workspace"}
        </Link>
        {item.page && (
          <>
            <span>·</span>
            <code className="break-all">{item.page}</code>
          </>
        )}
      </div>
      <p className="text-sm break-words whitespace-pre-line">{item.message}</p>
      {item.screenshotUrl && (
        <a
          href={item.screenshotUrl}
          target="_blank"
          rel="noreferrer"
          className="relative block aspect-video w-full max-w-sm overflow-hidden rounded-xl border border-border"
        >
          <Image
            src={item.screenshotUrl}
            alt="Screenshot sent with the feedback (opens full size)"
            fill
            sizes="384px"
            className="object-cover object-top"
          />
        </a>
      )}
      {item.user_agent && (
        <p className="text-xs break-all text-muted-foreground">{item.user_agent}</p>
      )}
      <FeedbackActions id={item.id} status={item.status as "new" | "done"} />
    </li>
  );
}

async function FeedbackList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/feedback">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const filter = isFeedbackFilter(params.filter) ? params.filter : "new";
  const page = readPage(params.page);
  const list = await listFeedback(filter, page);

  return (
    <div className="space-y-4">
      <nav aria-label="Feedback filters" className="flex flex-wrap gap-2">
        {Object.entries(feedbackFilters).map(([id, label]) => (
          <Link
            key={id}
            href={adminHref("feedback", { filter: id === "new" ? undefined : id })}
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
      {list.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No feedback here.</p>
      ) : (
        <ul className="space-y-3">
          {list.rows.map((item) => (
            <FeedbackCard key={item.id} item={item} />
          ))}
        </ul>
      )}
      <Pager
        path={PATH}
        params={{ filter: filter === "new" ? undefined : filter }}
        page={page}
        hasMore={list.hasMore}
      />
    </div>
  );
}

export default function AdminFeedbackPage({ searchParams }: PageProps<"/admin/feedback">) {
  return (
    <PageContainer>
      <PageHeader
        title="Feedback"
        description="What beta users sent with “Send feedback”, newest first."
      />
      <Suspense fallback={<ListSkeleton rows={5} />}>
        <FeedbackList searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
