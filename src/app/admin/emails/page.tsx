import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { siteConfig } from "@config/site";
import { SendTestEmail } from "@/components/admin/send-test-email";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { PanelSkeleton } from "@/components/dashboard/skeletons";
import { emailTemplateIds, emailTemplates, isEmailTemplateId } from "@/emails";
import { emailSamples } from "@/emails/samples";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/admin";
import { renderEmail } from "@/server/email-queue";

// /admin/emails — every email template with sample data (as it looks in an inbox), a "send me
// a test" button, and the latest emails in the outbox with how sending went. Admin only.

export const metadata: Metadata = {
  title: `Emails admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const PATH = "/admin/emails";

async function Preview({
  searchParams,
}: {
  searchParams: PageProps<"/admin/emails">["searchParams"];
}) {
  await requireAdmin();
  const { template: asked } = await searchParams;
  const template =
    typeof asked === "string" && isEmailTemplateId(asked) ? asked : emailTemplateIds[0]!;
  const email = await renderEmail(template, emailSamples[template], {
    unsubscribeUrl: "#unsubscribe",
  });
  const { data: recent } = await createSupabaseAdminClient()
    .from("email_outbox")
    .select("id, template, status, attempts, last_error, created_at")
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="space-y-8">
      <nav aria-label="Templates" className="flex flex-wrap gap-2">
        {emailTemplateIds.map((id) => (
          <Link
            key={id}
            href={`${PATH}?template=${id}`}
            aria-current={id === template ? "page" : undefined}
            className={cn(
              "inline-flex items-center rounded-full border border-border px-3 py-1.5 text-sm touch:min-h-11",
              id === template
                ? "bg-surface-elevated text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {emailTemplates[id].label}
          </Link>
        ))}
      </nav>

      {email && (
        <section aria-labelledby="preview-title" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="preview-title" className="font-heading text-lg font-semibold">
                {email.subject}
              </h2>
              <p className="text-xs text-muted-foreground">
                {emailTemplates[template].category === "account"
                  ? "Account email (always sent)"
                  : `Can be switched off (${emailTemplates[template].category})`}
              </p>
            </div>
            <SendTestEmail template={template} />
          </div>
          <iframe
            title={`Preview: ${email.subject}`}
            srcDoc={email.html}
            sandbox=""
            className="h-[760px] w-full rounded-2xl border border-border bg-background"
          />
          <details className="rounded-2xl border border-border bg-surface p-4 text-sm">
            <summary className="cursor-pointer touch:py-3">Plain-text version</summary>
            <pre className="mt-3 whitespace-pre-wrap text-muted-foreground">{email.text}</pre>
          </details>
        </section>
      )}

      <section aria-labelledby="outbox-title">
        <h2 id="outbox-title" className="mb-3 font-heading text-lg font-semibold">
          Latest emails
        </h2>
        <ul className="divide-y divide-border rounded-2xl border border-border bg-surface text-sm">
          {(recent ?? []).length === 0 && (
            <li className="px-4 py-3 text-muted-foreground">None yet.</li>
          )}
          {(recent ?? []).map((row) => (
            <li key={row.id} className="flex flex-wrap justify-between gap-2 px-4 py-2">
              <span>
                {row.template}
                {row.last_error && (
                  <span className="block text-xs text-danger">{row.last_error}</span>
                )}
              </span>
              <span className="text-xs text-muted-foreground">
                {row.status} · {row.attempts} {row.attempts === 1 ? "try" : "tries"} ·{" "}
                {new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default function AdminEmailsPage({ searchParams }: PageProps<"/admin/emails">) {
  return (
    <PageContainer>
      <PageHeader
        title="Emails"
        description="Every email template with sample data, and how sending went."
      />
      <Suspense fallback={<PanelSkeleton className="h-96" />}>
        <Preview searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
