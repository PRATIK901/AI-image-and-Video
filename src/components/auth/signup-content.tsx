import { CheckIcon, GiftIcon, LinkIcon } from "lucide-react";
import { bonusCredits, freeTrialLine, getPlan, isPlanId } from "@config/pricing";
import { AuthForm } from "@/components/auth/auth-form";
import { appHomeHref } from "@/lib/redirects";
import { normalizeProductUrl } from "@/lib/product-url";
import { signupCodes } from "@/server/beta-links";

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
  // from an /invite/<code> or /r/<code> link (used when onboarding finishes)
  const codes = await signupCodes();

  return (
    <>
      {(productUrl || chosenPlan || codes.invite || codes.referral) && (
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
          {codes.invite && (
            <li className="flex items-center gap-2">
              <GiftIcon aria-hidden className="size-4 shrink-0 text-brand-cyan" />
              <span>
                Invite code <span className="font-medium text-foreground">{codes.invite}</span> will
                be added when you finish signing up.
              </span>
            </li>
          )}
          {codes.referral && !codes.invite && (
            <li className="flex items-center gap-2">
              <GiftIcon aria-hidden className="size-4 shrink-0 text-brand-cyan" />
              <span>
                A friend invited you: you both get {bonusCredits.referral} bonus credits after your
                first ad.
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
