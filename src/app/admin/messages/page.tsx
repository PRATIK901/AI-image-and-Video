import type { Metadata } from "next";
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
  contactFilters,
  isContactFilter,
  listContactMessages,
  type AdminContactMessage,
} from "@/server/contact";

// /admin/messages — messages from the public /contact form (each one is emailed to ADMIN_EMAIL
// too; Reply there answers the visitor). Read them, mark them done. Admin only.

export const metadata: Metadata = {
  title: `Contact messages · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = adminHref("messages");

function MessageCard({ item }: { item: AdminContactMessage }) {
  const reply = `mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.topic}`)}`;
  return (
    <li className="space-y-3 rounded-2xl glass p-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant={item.status === "new" ? "new" : "secondary"}>
          {item.status === "new" ? "to answer" : "done"}
        </Badge>
        <span>{adminDateTime(item.created_at)}</span>
        <span>·</span>
        <span>{item.topic}</span>
      </div>
      <p className="text-sm">
        <span className="font-medium">{item.name}</span>
        {item.company && <span className="text-muted-foreground"> · {item.company}</span>}
        <span className="text-muted-foreground"> · </span>
        <a href={reply} className="break-all underline underline-offset-4 touch:min-h-11">
          {item.email}
        </a>
      </p>
      <p className="text-sm break-words whitespace-pre-line">{item.message}</p>
      <FeedbackActions id={item.id} status={item.status as "new" | "done"} kind="contact" />
    </li>
  );
}

async function MessageList({
  searchParams,
}: {
  searchParams: PageProps<"/admin/messages">["searchParams"];
}) {
  await requireAdmin();
  const params = await searchParams;
  const filter = isContactFilter(params.filter) ? params.filter : "new";
  const page = readPage(params.page);
  const list = await listContactMessages(filter, page);

  return (
    <div className="space-y-4">
      <nav aria-label="Message filters" className="flex flex-wrap gap-2">
        {Object.entries(contactFilters).map(([id, label]) => (
          <Link
            key={id}
            href={adminHref("messages", { filter: id === "new" ? undefined : id })}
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
        <p className="text-sm text-muted-foreground">No messages here.</p>
      ) : (
        <ul className="space-y-3">
          {list.rows.map((item) => (
            <MessageCard key={item.id} item={item} />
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

export default function AdminMessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  return (
    <PageContainer>
      <PageHeader
        title="Contact messages"
        description="What visitors sent with the contact form, newest first. Reply by email."
      />
      <Suspense fallback={<ListSkeleton rows={5} />}>
        <MessageList searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
