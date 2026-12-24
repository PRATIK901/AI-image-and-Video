import type { Metadata } from "next";
import { Suspense } from "react";
import { adminHref } from "@config/admin";
import { invitePath } from "@config/beta";
import { bonusCredits } from "@config/pricing";
import { siteConfig } from "@config/site";
import { InviteCodeToggle, NewInviteCodeForm } from "@/components/admin/invite-admin";
import { Pager } from "@/components/admin/pager";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { ListSkeleton } from "@/components/dashboard/skeletons";
import { Badge } from "@/components/ui/badge";
import { adminDate, adminNumber, readPage } from "@/lib/admin-format";
import { requireAdmin } from "@/server/admin";
import { listInviteCodes } from "@/server/invites";

// /admin/invites — beta invite codes: make one (credits, how many teams, last day), share its
// link (/invite/<code>) and turn codes off. Each team can use one invite code. Admin only.

export const metadata: Metadata = {
  title: `Invite codes · Admin · ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

async function InviteCodes({
  searchParams,
}: {
  searchParams: PageProps<"/admin/invites">["searchParams"];
}) {
  await requireAdmin();
  const page = readPage((await searchParams).page);
  const list = await listInviteCodes(page);

  return (
    <div className="space-y-6">
      <NewInviteCodeForm />
      {list.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No invite codes yet.</p>
      ) : (
        <ul className="space-y-3">
          {list.rows.map((code) => {
            const link = new URL(invitePath(code.code), siteConfig.url).toString();
            return (
              <li
                key={code.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl glass p-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="font-semibold">{code.code}</code>
                    <Badge variant={code.active ? "new" : "secondary"}>
                      {code.active ? "on" : "off"}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {adminNumber(code.credits)} credits · used {adminNumber(code.uses)} of{" "}
                    {adminNumber(code.max_uses)}
                    {code.expires_at ? ` · until ${adminDate(code.expires_at)}` : ""}
                    {code.note ? ` · ${code.note}` : ""}
                  </p>
                  <p className="text-xs break-all text-muted-foreground">{link}</p>
                </div>
                <InviteCodeToggle id={code.id} active={code.active} />
              </li>
            );
          })}
        </ul>
      )}
      <Pager path={adminHref("invites")} params={{}} page={page} hasMore={list.hasMore} />
    </div>
  );
}

export default function AdminInvitesPage({ searchParams }: PageProps<"/admin/invites">) {
  return (
    <PageContainer>
      <PageHeader
        title="Invite codes"
        description={`Bonus credits for beta testers (one code per team, up to ${adminNumber(bonusCredits.inviteMaxCredits)} credits). Like referral credits, they keep the trial's limits (Standard, watermarked) until the team buys credits.`}
      />
      <Suspense fallback={<ListSkeleton rows={4} />}>
        <InviteCodes searchParams={searchParams} />
      </Suspense>
    </PageContainer>
  );
}
