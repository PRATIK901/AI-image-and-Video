# src/app/(dashboard)

The logged-in app: create ad, my ads, presenters, brand kit, credits and billing, settings.

- Route group: `(dashboard)` is NOT part of the URL. `src/app/(dashboard)/ads/page.tsx` → `/ads`.
- Every page here requires a logged-in user.
- Live job status comes from Supabase Realtime.
