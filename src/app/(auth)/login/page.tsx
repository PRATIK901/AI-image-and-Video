import Link from "next/link";
import { Suspense } from "react";
import { authContent } from "@config/onboarding";
import { siteConfig } from "@config/site";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginContent } from "@/components/auth/login-content";
import { pageMetadata } from "@/lib/seo";

export const metadata = {
  ...pageMetadata({
    title: siteConfig.auth.login.label,
    description: authContent.login.description,
    path: siteConfig.auth.login.href,
  }),
  robots: { index: false, follow: true },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const { signup } = siteConfig.auth;
  return (
    <>
      <AuthHeading title={authContent.login.title} description={authContent.login.description} />
      {/* ?next= and ?error= are read inside this boundary (instant navigation). */}
      <Suspense fallback={<AuthFormSkeleton />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-sm text-muted-foreground">
        New here?{" "}
        <Link
          href={signup.href}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          Create a free account
        </Link>
      </p>
    </>
  );
}
