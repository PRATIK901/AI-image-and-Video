import { AuthForm } from "@/components/auth/auth-form";
import { safeNextPath } from "@/lib/redirects";

const errors: Record<string, string> = {
  google: "Google sign-in didn't finish. Please try again, or use your email.",
};

// Reads ?next= (where to go after signing in) and ?error=. Rendered inside <Suspense>.
export async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? errors[params.error] : undefined;
  return <AuthForm next={safeNextPath(params.next)} initialError={error} />;
}
