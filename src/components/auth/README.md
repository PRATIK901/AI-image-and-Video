# src/components/auth

Sign-in and onboarding pieces (texts in `config/onboarding.ts`).

- `auth-form.tsx` — "Continue with Google" + email → 6-digit code (client component). With
  `NEXT_PUBLIC_TURNSTILE_SITE_KEY` set it shows the Turnstile check and sends its token.
- `turnstile.tsx` — Cloudflare Turnstile widget (explicit rendering; a token works once, so the form
  resets it after every "send code").
- `login-content.tsx`, `signup-content.tsx`, `onboarding-content.tsx` — server parts that read the
  page address / session inside `<Suspense>` and pass it to the forms.
- `onboarding-wizard.tsx` — the 3 onboarding steps with progress bar; "Your workspace is ready" when
  the free trial was refused (already used / too many from this IP).
- `auth-heading.tsx`, `auth-form-skeleton.tsx`, `google-icon.tsx` (Google's official colours — allowed exception to the no-hex rule).
