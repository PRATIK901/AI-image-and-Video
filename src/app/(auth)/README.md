# src/app/(auth)

Sign-in and onboarding (Supabase Auth: Google + 6-digit email code). The group name `(auth)` is
NOT part of the URL: `src/app/(auth)/login/page.tsx` → `/login`.

- `layout.tsx` — split layout: form on the left, looping sample ads on the right (large screens).
- `login/`, `signup/` — the sign-in pages (`/signup?url=…&plan=…` keeps the product link and plan).
- `onboarding/` — 3 steps after the first sign-in; `actions.ts` calls `complete_onboarding` in Postgres
  (profile, declarations, workspace + owner, 600 trial credits — all at once). The trial is given
  once per email / Google account and at most 3 per IP a day (keyed hashes in `trial_claims`);
  disposable emails can't finish onboarding.
- `auth/callback/route.ts` — Google comes back here (`/auth/callback`).
- `actions.ts` — server actions: Google, send code (refuses disposable emails, limited per IP /
  email, passes the Turnstile token to Supabase), verify code, sign out.

The AI-content declaration and Acceptable Use Policy are accepted in onboarding step 3 (stored in
the `declarations` table). Who may open which page: `src/proxy.ts`.
