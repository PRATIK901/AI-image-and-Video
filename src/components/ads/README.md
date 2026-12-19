# src/components/ads

- `ad-status.tsx` — `AdStatus`: the live status of an ad and its hook variations on
  `/app/ads/<id>`. Each ad shows its step timeline (Voice → Presenter → B-roll → Assembly, from
  `variantTimeline()` in `src/lib/ad-plan.ts`), "About N min left (estimate)" (`secondsLeft()`,
  typical times in `config/generation.ts`, shown only in the browser), and for a failed ad
  "Needs retry" with a **Retry** button (`retryAd` in `src/app/(dashboard)/app/ads/[adId]/actions.ts`).
  Live through Supabase Realtime by `useAdProgress()` (`src/lib/use-ad-progress.ts`: ads, jobs and
  render tasks of the project). Client.
- `caption-editor.tsx` — `CaptionEditor`: "Edit captions" on a ready ad. One box per caption line
  (from `ad_variants.captions`, the lines in the current video); saving calls `editCaptions`
  (same actions file) → only the video is put together again, free, at most
  `captionEdits.maxRerenders` times per ad (`config/ad-style.ts`). Client.
- `more-variations.tsx` — `MoreVariations`: "Make more variations" (on once the main ad is
  ready). Tick the script's hooks that aren't ads yet or "Write hook" in a style (`writeHook`),
  see the price (the tier's extra-hook price × hooks), then `makeVariations`. Limits:
  `moreVariations` in `config/ad-style.ts`. Client.
- The "Download A/B pack" button in `ad-status.tsx` links to `abPackHref(projectId)`
  (`src/lib/ab-pack.ts`).
