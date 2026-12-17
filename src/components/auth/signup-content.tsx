import { CheckIcon, LinkIcon } from "lucide-react";
import { freeTrialLine, getPlan, isPlanId } from "@config/pricing";
import { AuthForm } from "@/components/auth/auth-form";
import { appHomeHref } from "@/lib/redirects";
import { normalizeProductUrl } from "@/lib/product-url";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Reads ?url= (product link from the home page) and ?plan= (from pricing), shows them, and
// carries them through sign-in and onboarding to /app. Rendered inside <Suspense>.
export async function SignupContent({
  searchParams,
}: {
  searchParams: PageProps<"/signup">["searchParams"];
}) {
  const params = await searchParams;
  const productUrl = normalizeProductUrl(first(params.url) ?? "");
  const plan = first(params.plan);
  const chosenPlan = isPlanId(plan) ? getPlan(plan) : null;

  return (
    <>
      {(productUrl || chosenPlan) && (
        <ul className="mb-6 space-y-2 rounded-xl glass p-4 text-sm">
          {productUrl && (
            <li className="flex items-center gap-2">
              <LinkIcon aria-hidden className="size-4 shrink-0 text-brand-cyan" />
              <span className="min-w-0 truncate">
                Your first ad will use{" "}
                <span className="font-medium text-foreground">{new URL(productUrl).hostname}</span>
              </span>
            </li>
          )}
          {chosenPlan && (
            <li className="flex items-center gap-2">
              <CheckIcon aria-hidden className="size-4 shrink-0 text-success" />
              <span>
                {chosenPlan.name} plan chosen — you start on the free trial, upgrade any time.
              </span>
            </li>
          )}
        </ul>
      )}
      <AuthForm next={appHomeHref({ url: productUrl, plan })} />
      <p className="mt-2 text-sm text-muted-foreground">{freeTrialLine}</p>
    </>
  );
}
