# src/app/(dashboard)

The signed-in app under `/app`. The group name `(dashboard)` is NOT part of the URL:
`src/app/(dashboard)/app/page.tsx` → `/app`.

- `app/layout.tsx` — the app shell: sidebar (computers), top bar, bottom tab bar (phones).
- `app/page.tsx` — `/app` home (sections in `src/components/dashboard/home/`).
- `app/actions.ts` — server actions: `switchWorkspace()`.
- `app/create`, `ads`, `products`, `presenters`, `brand-kit`, `images`, `templates`, `billing`,
  `settings` — one page per sidebar section (names and order in `config/app.ts`).

Rules:

- Every page needs a signed-in user who finished onboarding. Read data with `getAppContext()`
  (`src/server/dashboard.ts`, which calls `requireOnboardedUser()`) inside `<Suspense>` with a skeleton.
  `src/proxy.ts` already sends signed-out visitors to /login.
- No data yet → show an `EmptyState`. Live updates come from Supabase Realtime (see `CreditPill`).
