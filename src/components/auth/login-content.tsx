import { AuthForm } from "@/components/auth/auth-form";
import { safeNextPath } from "@/lib/redirects";

const errors: Record<string, string> = {
  google: "Google sign-in didn't finish. Please try again, or use your email.",
  link: "That sign-in link didn't work: it may have expired or been used, or it was opened in a different browser. Enter your email for a new one — then type the code, or open the link in this browser.",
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
