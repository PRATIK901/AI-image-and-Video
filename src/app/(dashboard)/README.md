# src/app/(dashboard)

The signed-in app under `/app`: create ad, my ads, presenters, brand kit, credits and billing,
settings. The group name `(dashboard)` is NOT part of the URL: `src/app/(dashboard)/app/page.tsx` → `/app`.

- Every page here needs a signed-in user who finished onboarding: call `requireOnboardedUser()`
  (`src/server/account.ts`) inside `<Suspense>`. `src/proxy.ts` already sends signed-out visitors to /login.
- Live job status comes from Supabase Realtime.
