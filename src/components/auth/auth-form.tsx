"use client";

import { ArrowLeftIcon, Loader2Icon, MailIcon } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { authContent, otpLength } from "@config/onboarding";
import { sendEmailCode, signInWithGoogle, verifyEmailCode } from "@/app/(auth)/actions";
import { GoogleIcon } from "@/components/auth/google-icon";
import { Turnstile } from "@/components/auth/turnstile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { publicEnv } from "@/lib/public-env";
import { emailSchema } from "@/lib/validation/auth";

const RESEND_SECONDS = 60;
// Empty = no "are you human" check (local development without Turnstile keys).
const captchaSiteKey = publicEnv.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

function Spinner() {
  return <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none" />;
}

/**
 * Sign-in form used by /login and /signup: "Continue with Google", or email → 6-digit code.
 * New emails get an account automatically. `next` = where to go after signing in.
 */
export function AuthForm({ next, initialError }: { next: string; initialError?: string }) {
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  // Only errors about the typed email / code mark the input red (not e.g. a Google error).
  const [inputInvalid, setInputInvalid] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [pending, startTransition] = useTransition();
  const [googleState, googleAction, googlePending] = useActionState(signInWithGoogle, null);
  const codeInput = useRef<HTMLInputElement>(null);
  // Turnstile: the current token (single use) and a counter that asks the widget for a new one
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaReset, setCaptchaReset] = useState(0);

  // Count down until "Send a new code" can be used again.
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  function requestCode(isResend: boolean) {
    setError(null);
    setInputInvalid(false);
    setNotice(null);
    if (captchaSiteKey && !captchaToken) {
      setError(authContent.captchaNeeded);
      return;
    }
    startTransition(async () => {
      const result = await sendEmailCode(email, next, captchaToken);
      // The token has been used (or refused): the widget makes a new one for the next try.
      if (captchaSiteKey) setCaptchaReset((count) => count + 1);
      if (result && "error" in result) {
        setError(result.error);
        setInputInvalid(true);
        return;
      }
      setStep("code");
      setCode("");
      setCooldown(RESEND_SECONDS);
      if (isResend) setNotice("We sent you a new code.");
    });
  }

  function handleEmailSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      setInputInvalid(true);
      return;
    }
    requestCode(false);
  }

  function verify(value: string) {
    setError(null);
    setInputInvalid(false);
    setNotice(null);
    startTransition(async () => {
      // On success the server redirects, so a result only comes back on failure.
      const result = await verifyEmailCode(email, value, next);
      if (result && "error" in result) {
        setError(result.error);
        setInputInvalid(true);
        setCode("");
        codeInput.current?.focus();
      }
    });
  }

  function handleCodeChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, otpLength);
    setCode(digits);
    // Pasting or auto-filling all digits signs in straight away.
    if (digits.length === otpLength && !pending) verify(digits);
  }

  const googleError = googleState && "error" in googleState ? googleState.error : null;

  return (
    <div className="space-y-6">
      <form action={googleAction}>
        <input type="hidden" name="next" value={next} />
        <Button
          type="submit"
          variant="outline"
          size="lg"
          className="w-full"
          disabled={googlePending}
        >
          {googlePending ? <Spinner /> : <GoogleIcon className="size-5" />}
          {authContent.google}
        </Button>
        {googleError && (
          <p role="alert" className="mt-2 text-sm text-danger">
            {googleError}
          </p>
        )}
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground uppercase">
        <span aria-hidden className="h-px flex-1 bg-border" />
        or
        <span aria-hidden className="h-px flex-1 bg-border" />
      </div>

      {step === "email" ? (
        <form onSubmit={handleEmailSubmit} noValidate className="space-y-3">
          <label htmlFor="auth-email" className="block text-sm font-medium">
            {authContent.emailLabel}
          </label>
          <Input
            id="auth-email"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder={authContent.emailPlaceholder}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={inputInvalid || undefined}
            aria-describedby={inputInvalid ? "auth-message" : undefined}
            className="h-12 text-base"
            required
          />
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? <Spinner /> : <MailIcon aria-hidden />}
            {authContent.sendCode}
          </Button>
        </form>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            verify(code);
          }}
          noValidate
          className="space-y-3"
        >
          <p className="text-sm text-muted-foreground">
            {authContent.codeSentTo} <strong className="text-foreground">{email}</strong>. It can
            take a minute — check your spam folder too. If the email has a link instead, open it in
            this browser.
          </p>
          <label htmlFor="auth-code" className="block text-sm font-medium">
            {authContent.codeLabel}
          </label>
          <Input
            ref={codeInput}
            id="auth-code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={otpLength}
            placeholder={"•".repeat(otpLength)}
            value={code}
            onChange={(event) => handleCodeChange(event.target.value)}
            aria-invalid={inputInvalid || undefined}
            aria-describedby={inputInvalid ? "auth-message" : undefined}
            className="h-14 text-center font-mono text-2xl tracking-[0.5em]"
            required
          />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={pending || code.length !== otpLength}
          >
            {pending && <Spinner />}
            {authContent.verify}
          </Button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setStep("email");
                setError(null);
                setInputInvalid(false);
                setNotice(null);
              }}
            >
              <ArrowLeftIcon aria-hidden />
              {authContent.changeEmail}
            </Button>
            <Button
              type="button"
              variant="link"
              size="sm"
              disabled={pending || cooldown > 0}
              onClick={() => requestCode(true)}
            >
              {cooldown > 0 ? `${authContent.resend} in ${cooldown}s` : authContent.resend}
            </Button>
          </div>
        </form>
      )}

      {captchaSiteKey && (
        <Turnstile siteKey={captchaSiteKey} onToken={setCaptchaToken} resetKey={captchaReset} />
      )}

      {/* Announced to screen readers when it changes */}
      <div id="auth-message" aria-live="polite" className="min-h-5 text-sm">
        {error && (
          <p role="alert" className="text-danger">
            {error}
          </p>
        )}
        {notice && <p className="text-success">{notice}</p>}
      </div>
    </div>
  );
}
