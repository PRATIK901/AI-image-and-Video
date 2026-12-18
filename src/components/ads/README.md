# src/components/ads

- `ad-status.tsx` — `AdStatus`: the live status of an ad and its hook variations on
  `/app/ads/<id>`. Each ad shows its step timeline (Voice → Presenter → B-roll → Assembly, from
  `variantTimeline()` in `src/lib/ad-plan.ts`), "About N min left (estimate)" (`secondsLeft()`,
  typical times in `config/generation.ts`, shown only in the browser), and for a failed ad
  "Needs retry" with a **Retry** button (`retryAd` in `src/app/(dashboard)/app/ads/[adId]/actions.ts`).
  Live through Supabase Realtime by `useAdProgress()` (`src/lib/use-ad-progress.ts`: ads, jobs and
  render tasks of the project). Client.
