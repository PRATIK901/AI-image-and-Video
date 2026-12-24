import { DownloadIcon, LogOutIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { accountDataContent, accountExportHref } from "@config/account";
import { emailPreferencesContent } from "@config/emails";
import { appTitle } from "@config/app";
import { siteConfig } from "@config/site";
import { signOut } from "@/app/(auth)/actions";
import { CookieSettingsButton } from "@/components/consent/consent-banner";
import { PageContainer, PageHeader } from "@/components/dashboard/page-header";
import { DeleteAccount } from "@/components/settings/delete-account";
import { EmailPreferences } from "@/components/settings/email-preferences";
import { SettingsSkeleton } from "@/components/dashboard/skeletons";
import { Reveal } from "@/components/motion/page-transition";
import { Button, buttonVariants } from "@/components/ui/button";
import { publicEnv } from "@/lib/env";
import { hasPaymentRecords } from "@/server/account-deletion";
import { getAppContext, getEmailPreferences } from "@/server/dashboard";

export const metadata: Metadata = { title: appTitle("settings") };

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-3">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-medium wrap-anywhere">{value}</dd>
    </div>
  );
}

async function SettingsContent() {
  const { user, workspace } = await getAppContext();
  const [preferences, keepsPayments] = await Promise.all([
    getEmailPreferences(user.id),
    hasPaymentRecords(user.id),
  ]);
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <section aria-labelledby="profile-title" className="rounded-2xl glass p-6">
        <h2 id="profile-title" className="font-heading text-lg font-semibold">
          Your profile
        </h2>
        <dl className="mt-2 divide-y divide-border">
          <Row label="Name" value={user.name || "—"} />
          <Row label="Email" value={user.email} />
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <form action={signOut}>
            <Button type="submit" variant="outline">
              <LogOutIcon aria-hidden />
              Sign out
            </Button>
          </form>
          {publicEnv.NEXT_PUBLIC_POSTHOG_KEY && (
            <CookieSettingsButton className={buttonVariants({ variant: "ghost" })} />
          )}
        </div>
      </section>
      <section aria-labelledby="workspace-title" className="rounded-2xl glass p-6">
        <h2 id="workspace-title" className="font-heading text-lg font-semibold">
          Workspace
        </h2>
        <dl className="mt-2 divide-y divide-border">
          <Row label="Brand" value={workspace.name} />
          <Row label="Currency" value={workspace.currency} />
          <Row
            label="Your role"
            value={workspace.role.charAt(0).toUpperCase() + workspace.role.slice(1)}
          />
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Editing your profile and inviting team members are coming soon. Need a change now? Email{" "}
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="text-foreground underline-offset-4 hover:underline"
          >
            {siteConfig.supportEmail}
          </a>
          .
        </p>
      </section>
      <section
        id="email-preferences"
        aria-labelledby="email-preferences-title"
        className="scroll-mt-20 rounded-2xl glass p-6 md:col-span-2"
      >
        <h2 id="email-preferences-title" className="font-heading text-lg font-semibold">
          {emailPreferencesContent.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{emailPreferencesContent.description}</p>
        <div className="mt-2 divide-y divide-border">
          <EmailPreferences initial={preferences} />
        </div>
      </section>
      <section
        id="your-data"
        aria-labelledby="your-data-title"
        className="scroll-mt-20 rounded-2xl glass p-6 md:col-span-2"
      >
        <h2 id="your-data-title" className="font-heading text-lg font-semibold">
          {accountDataContent.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{accountDataContent.description}</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">{accountDataContent.export.description}</p>
            <a href={accountExportHref} download className={buttonVariants({ variant: "outline" })}>
              <DownloadIcon aria-hidden />
              {accountDataContent.export.label}
            </a>
          </div>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Deletes your ads, files and account for good. Unused credits are lost.
            </p>
            <DeleteAccount email={user.email} keepsPayments={keepsPayments} />
          </div>
        </div>
      </section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <PageContainer>
      <PageHeader title={appTitle("settings")} description="Your account and workspace." />
      <Reveal fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Reveal>
      <p className="mt-8 text-sm text-muted-foreground">
        <Link href={siteConfig.links.terms.href} className="underline-offset-4 hover:underline">
          {siteConfig.links.terms.label}
        </Link>
        {" · "}
        <Link href={siteConfig.links.privacy.href} className="underline-offset-4 hover:underline">
          {siteConfig.links.privacy.label}
        </Link>
      </p>
    </PageContainer>
  );
}
