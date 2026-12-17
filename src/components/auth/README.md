# src/components/auth

Sign-in and onboarding pieces (texts in `config/onboarding.ts`).

- `auth-form.tsx` — "Continue with Google" + email → 6-digit code (client component).
- `login-content.tsx`, `signup-content.tsx`, `onboarding-content.tsx` — server parts that read the
  page address / session inside `<Suspense>` and pass it to the forms.
- `onboarding-wizard.tsx` — the 3 onboarding steps with progress bar.
- `auth-heading.tsx`, `auth-form-skeleton.tsx`, `google-icon.tsx` (Google's official colours — allowed exception to the no-hex rule).
