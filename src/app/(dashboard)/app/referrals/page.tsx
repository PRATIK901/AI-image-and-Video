import type { Metadata } from "next";
import { appTitle } from "@config/app";
import { bonusCredits } from "@config/pricing";
import { CopyReferralLink } from "@/components/beta/copy-referral-link";
import { PageContainer, PageHeader, SectionHeading } from "@/components/dashboard/page-header";
import { ReferralsSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { getAppContext } from "@/server/dashboard";
import { getReferralLink, getReferralStats } from "@/server/referrals";

// /app/referrals — the workspace's referral link and how many friends joined. Rewards are
// given by the database after a friend's first finished ad (src/server/referrals.ts).

export const metadata: Metadata = { title: appTitle("referrals") };

const credits = bonusCredits.referral.toLocaleString("en-IN");

const steps = [
  "Send your link to a friend who runs a brand.",
  "They sign up with it and get the free trial, like everyone.",
  `When their first ad is ready, you both get ${credits} bonus credits.`,
];

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl glass p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-heading text-2xl font-semibold">{value}</dd>
    </div>
  );
}

async function ReferralsContent() {
  const { workspace } = await getAppContext();
  const [link, stats] = await Promise.all([
    getReferralLink(workspace.id),
    getReferralStats(workspace.id),
  ]);
  return (
    <div className="space-y-8">
      <section aria-labelledby="link-title" className="rounded-2xl glass p-6">
        <h2 id="link-title" className="font-heading text-lg font-semibold">
          Your link
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Anyone who signs up with it counts as your friend for {stats.rewardsLeft} more reward
          {stats.rewardsLeft === 1 ? "" : "s"}.
        </p>
        <CopyReferralLink link={link} />
      </section>

      <section aria-labelledby="stats-title">
        <SectionHeading id="stats-title">Your referrals</SectionHeading>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3">
          <Stat label="Friends who joined" value={String(stats.joined)} />
          <Stat label="Waiting for their first ad" value={String(stats.waiting)} />
          <Stat label="Credits you earned" value={stats.creditsEarned.toLocaleString("en-IN")} />
        </dl>
      </section>

      <section aria-labelledby="how-title">
        <SectionHeading id="how-title">How it works</SectionHeading>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step} className="rounded-2xl glass p-4 text-sm">
              <span className="font-heading text-lg font-semibold text-brand-cyan">
                {index + 1}
              </span>
              <p className="mt-1">{step}</p>
            </li>
          ))}
        </ol>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          <li>Only new people count: one free trial per person, and not members of your team.</li>
          <li>
            Up to {bonusCredits.maxReferralRewards} rewards per workspace. Bonus credits don&apos;t
            expire.
          </li>
          <li>
            Bonus credits work like the free trial (Standard ads with a watermark) until your team
            buys credits or a plan.
          </li>
        </ul>
      </section>
    </div>
  );
}

export default function ReferralsPage() {
  return (
    <PageContainer>
      <PageHeader
        title={appTitle("referrals")}
        description={`Invite a friend: you both get ${credits} bonus credits after their first ad.`}
      />
      <Reveal fallback={<ReferralsSkeleton />}>
        <ReferralsContent />
      </Reveal>
    </PageContainer>
  );
}
