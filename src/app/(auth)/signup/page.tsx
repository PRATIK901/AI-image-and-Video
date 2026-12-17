import Link from "next/link";
import { Suspense } from "react";
import { authContent } from "@config/onboarding";
import { siteConfig } from "@config/site";
import { AuthFormSkeleton } from "@/components/auth/auth-form-skeleton";
import { AuthHeading } from "@/components/auth/auth-heading";
import { SignupContent } from "@/components/auth/signup-content";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Sign up free",
  description: authContent.signup.description,
  path: siteConfig.auth.signup.href,
});

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { login } = siteConfig.auth;
  return (
    <>
      <AuthHeading title={authContent.signup.title} description={authContent.signup.description} />
      {/* ?url= and ?plan= are read inside this boundary (instant navigation). */}
      <Suspense fallback={<AuthFormSkeleton />}>
        <SignupContent searchParams={searchParams} />
      </Suspense>
      <p className="mt-6 text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={login.href}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {login.label}
        </Link>
      </p>
    </>
  );
}
