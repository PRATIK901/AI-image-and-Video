"use client";

import { ArrowLeftIcon, ArrowRightIcon, ExternalLinkIcon, Loader2Icon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import {
  categories,
  countries,
  declarations,
  jobRoles,
  onboardingContent,
} from "@config/onboarding";
import { currencyForCountry } from "@config/site";
import { signOut } from "@/app/(auth)/actions";
import { completeOnboarding } from "@/app/(auth)/onboarding/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  onboardingSchema,
  onboardingStepFields,
  type OnboardingField,
} from "@/lib/validation/onboarding";

type Values = {
  fullName: string;
  brandName: string;
  jobRole: string;
  country: string;
  category: string;
  acceptAiContent: boolean;
  acceptAcceptableUse: boolean;
};
type Errors = Partial<Record<OnboardingField, string>>;

const { steps } = onboardingContent;

/** Error text under a field, linked to it with aria-describedby. */
function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm text-danger">
      {message}
    </p>
  );
}

/** A card-style radio button (role, category). */
function ChoiceCard({
  name,
  value,
  checked,
  onChange,
  title,
  description,
  describedBy,
}: {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  title: string;
  description?: string;
  describedBy?: string;
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface/60 p-3 transition-colors hover:border-border-strong has-focus-visible:ring-3 has-focus-visible:ring-ring/60",
        checked && "border-brand-violet/70 bg-brand-violet/10",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        aria-describedby={describedBy}
        className="mt-0.5 size-4 shrink-0 accent-brand-violet"
      />
      <span className="min-w-0">
        <span className="block text-sm font-medium">{title}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
    </label>
  );
}

/**
 * The 3 onboarding steps with a progress bar: about you → your market → declarations.
 * Each step is checked before moving on; the last one calls the server to create the workspace.
 */
export function OnboardingWizard({
  next,
  email,
  defaults,
}: {
  next: string;
  email: string;
  defaults: { fullName: string; country: string };
}) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [values, setValues] = useState<Values>({
    fullName: defaults.fullName,
    brandName: "",
    jobRole: "",
    country: defaults.country,
    category: "",
    acceptAiContent: false,
    acceptAcceptableUse: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  // The workspace was made, but without the free trial (see completeOnboarding)
  const [ready, setReady] = useState<{ notice: string; next: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const heading = useRef<HTMLHeadingElement>(null);

  const isLast = step === steps.length - 1;
  const currency = currencyForCountry(values.country);

  function set<K extends keyof Values>(key: K, value: Values[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  /** Checks the fields of the current step. Returns true when they're all fine. */
  function validateStep(): boolean {
    const fields = onboardingStepFields[step];
    const result = onboardingSchema.safeParse(values);
    const found: Errors = {};
    for (const issue of result.success ? [] : result.error.issues) {
      const field = issue.path[0] as OnboardingField;
      if (fields.includes(field) && !found[field]) found[field] = issue.message;
    }
    setErrors(found);
    const firstInvalid = fields.find((field) => found[field]);
    if (firstInvalid) document.getElementById(`onboarding-${firstInvalid}`)?.focus();
    return !firstInvalid;
  }

  function goTo(nextStep: number) {
    setDirection(nextStep > step ? 1 : -1);
    setStep(nextStep);
    setServerError(null);
    // Move keyboard / screen-reader focus to the new step's title.
    requestAnimationFrame(() => heading.current?.focus());
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validateStep()) return;
    if (!isLast) {
      goTo(step + 1);
      return;
    }
    const parsed = onboardingSchema.safeParse(values);
    if (!parsed.success) return;
    startTransition(async () => {
      // On success the server redirects to the dashboard; a result only comes back on failure.
      const result = await completeOnboarding(parsed.data, next);
      if ("error" in result) setServerError(result.error);
      else setReady(result);
    });
  }

  const progress = ((step + 1) / steps.length) * 100;

  if (ready) {
    return (
      <div role="status" className="rounded-2xl glass p-6">
        <h1 className="text-2xl font-semibold tracking-tight">{onboardingContent.readyTitle}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{ready.notice}</p>
        <Link href={ready.next} className={cn(buttonVariants({ size: "lg" }), "mt-6")}>
          {onboardingContent.continue}
          <ArrowRightIcon aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">{onboardingContent.title}</span>
          <span className="text-muted-foreground">
            Step {step + 1} of {steps.length}
          </span>
        </div>
        <Progress value={progress} className="mt-3" aria-label="Onboarding progress" />
        <ol className="mt-3 grid grid-cols-3 gap-2 text-xs">
          {steps.map((item, index) => (
            <li
              key={item.title}
              aria-current={index === step ? "step" : undefined}
              className={cn(
                "truncate",
                index <= step ? "text-foreground" : "text-muted-foreground",
              )}
            >
              {item.title}
            </li>
          ))}
        </ol>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={step}
            custom={direction}
            initial={{ opacity: 0, x: direction * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -24 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            <h1
              ref={heading}
              tabIndex={-1}
              className="font-heading text-3xl font-bold tracking-tight outline-none"
            >
              {steps[step].title}
            </h1>
            <p className="mt-1 mb-6 text-muted-foreground">{steps[step].description}</p>

            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="onboarding-fullName" className="mb-1.5 block text-sm font-medium">
                    Your name
                  </label>
                  <Input
                    id="onboarding-fullName"
                    autoComplete="name"
                    value={values.fullName}
                    onChange={(event) => set("fullName", event.target.value)}
                    aria-invalid={errors.fullName ? true : undefined}
                    aria-describedby={errors.fullName ? "error-fullName" : undefined}
                    className="h-11"
                  />
                  <FieldError id="error-fullName" message={errors.fullName} />
                </div>
                <div>
                  <label
                    htmlFor="onboarding-brandName"
                    className="mb-1.5 block text-sm font-medium"
                  >
                    Brand or company name
                  </label>
                  <Input
                    id="onboarding-brandName"
                    autoComplete="organization"
                    placeholder="e.g. Glow Botanicals"
                    value={values.brandName}
                    onChange={(event) => set("brandName", event.target.value)}
                    aria-invalid={errors.brandName ? true : undefined}
                    aria-describedby={errors.brandName ? "error-brandName" : undefined}
                    className="h-11"
                  />
                  <FieldError id="error-brandName" message={errors.brandName} />
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">What describes you best?</legend>
                  <div id="onboarding-jobRole" tabIndex={-1} className="grid gap-2 outline-none">
                    {jobRoles.map((role) => (
                      <ChoiceCard
                        key={role.id}
                        name="jobRole"
                        value={role.id}
                        checked={values.jobRole === role.id}
                        onChange={(value) => set("jobRole", value)}
                        title={role.label}
                        description={role.description}
                        describedBy={errors.jobRole ? "error-jobRole" : undefined}
                      />
                    ))}
                  </div>
                  <FieldError id="error-jobRole" message={errors.jobRole} />
                </fieldset>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="onboarding-country" className="mb-1.5 block text-sm font-medium">
                    Country
                  </label>
                  {/* Native select: opens the phone's own picker on mobile. */}
                  <select
                    id="onboarding-country"
                    value={values.country}
                    onChange={(event) => set("country", event.target.value)}
                    aria-invalid={errors.country ? true : undefined}
                    aria-describedby="country-currency"
                    className="h-11 w-full rounded-lg border border-input bg-surface px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm"
                  >
                    {countries.map((country) => (
                      <option key={country.code} value={country.code}>
                        {country.name}
                      </option>
                    ))}
                  </select>
                  <p id="country-currency" className="mt-1.5 text-sm text-muted-foreground">
                    Prices will be shown in {currency === "INR" ? "₹ INR" : "$ USD"}.
                  </p>
                  <FieldError id="error-country" message={errors.country} />
                </div>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium">Main product category</legend>
                  <div
                    id="onboarding-category"
                    tabIndex={-1}
                    className="grid grid-cols-1 gap-2 outline-none sm:grid-cols-2"
                  >
                    {categories.map((category) => (
                      <ChoiceCard
                        key={category.id}
                        name="category"
                        value={category.id}
                        checked={values.category === category.id}
                        onChange={(value) => set("category", value)}
                        title={category.label}
                        describedBy={errors.category ? "error-category" : undefined}
                      />
                    ))}
                  </div>
                  <FieldError id="error-category" message={errors.category} />
                </fieldset>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-3">
                {declarations.map((declaration) => {
                  const error = errors[declaration.field];
                  return (
                    <div key={declaration.kind}>
                      <label
                        className={cn(
                          "flex cursor-pointer gap-3 rounded-xl border border-border bg-surface/60 p-4 has-focus-visible:ring-3 has-focus-visible:ring-ring/60",
                          values[declaration.field] && "border-brand-violet/70 bg-brand-violet/10",
                          error && "border-danger/60",
                        )}
                      >
                        <input
                          id={`onboarding-${declaration.field}`}
                          type="checkbox"
                          checked={values[declaration.field]}
                          onChange={(event) => set(declaration.field, event.target.checked)}
                          aria-invalid={error ? true : undefined}
                          aria-describedby={error ? `error-${declaration.field}` : undefined}
                          className="mt-0.5 size-5 shrink-0 accent-brand-violet"
                        />
                        <span className="text-sm leading-relaxed">{declaration.text}</span>
                      </label>
                      <a
                        href={declaration.link.href}
                        target="_blank"
                        rel="noopener"
                        className="mt-1.5 ml-1 inline-flex items-center gap-1 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                      >
                        Read the {declaration.link.label}
                        <ExternalLinkIcon aria-hidden className="size-3" />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                      <FieldError id={`error-${declaration.field}`} message={error} />
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div aria-live="polite" className="mt-4 min-h-5 text-sm">
          {serverError && (
            <p role="alert" className="text-danger">
              {serverError}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => goTo(step - 1)} disabled={pending}>
              <ArrowLeftIcon aria-hidden />
              {onboardingContent.back}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" size="lg" disabled={pending}>
            {pending && (
              <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" />
            )}
            {pending
              ? onboardingContent.finishing
              : isLast
                ? onboardingContent.finish
                : onboardingContent.next}
            {!pending && !isLast && <ArrowRightIcon aria-hidden />}
          </Button>
        </div>
      </form>

      <form action={signOut} className="mt-10 text-xs text-muted-foreground">
        Signed in as <span className="text-foreground">{email}</span>.{" "}
        <button type="submit" className="underline underline-offset-4 hover:text-foreground">
          Use another account
        </button>
      </form>
    </div>
  );
}
