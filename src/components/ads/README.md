# src/components/ads

- `ad-status.tsx` — `AdStatus`: the live status of an ad and its hook variations on
  `/app/ads/<id>` (queued → making voice & video → editing → ready, or failed with refund note),
  updated through Supabase Realtime by `useAdVariants()` (`src/lib/use-ad-variants.ts`). Client.
