import { LogOutIcon } from "lucide-react";
import type { Metadata } from "next";
import { siteConfig } from "@config/site";
import { signOut } from "@/app/(auth)/actions";
import { Button } from "@/components/ui/button";
import { pageMetadata } from "@/lib/seo";

// /account-suspended — where suspended people land (an admin suspended them in /admin/users).
// Signing in is blocked too (Supabase ban); this page covers a session that was already open.
// Not in the sitemap.

export const metadata: Metadata = {
  ...pageMetadata({
    title: siteConfig.auth.suspended.label,
    description: "This account can't be used right now.",
    path: siteConfig.auth.suspended.href,
  }),
  robots: { index: false, follow: false },
};

export default function AccountSuspendedPage() {
  return (
    <section className="mx-auto max-w-lg px-4 py-20 sm:py-28">
      <div className="space-y-5 rounded-2xl glass p-6 sm:p-8">
        <h1 className="font-heading text-2xl font-bold">Your account is suspended</h1>
        <p className="text-muted-foreground">
          You can&apos;t make ads or use your workspace right now. If you think this is a mistake,
          write to{" "}
          <a
            href={`mailto:${siteConfig.supportEmail}`}
            className="font-medium text-foreground underline decoration-brand-violet/60 underline-offset-4"
          >
            {siteConfig.supportEmail}
          </a>{" "}
          from the email you sign in with.
        </p>
        <form action={signOut}>
          <Button type="submit" variant="outline">
            <LogOutIcon aria-hidden />
            Sign out
          </Button>
        </form>
      </div>
    </section>
  );
}
