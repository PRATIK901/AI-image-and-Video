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
- `ad-player.tsx` — `AdPlayer`: the big player (versions as chips, 9:16 / 4:5 / 1:1 switcher,
  "AI-generated" label, optional download per format). Used live by `AdStatus` and by the public
  share page (`shared-player.tsx` → `SharedPlayer`). Never autoplays. Client.
- `report-ad-dialog.tsx` — `ReportAdDialog`: "Report this ad" on the share page (reason, version,
  details, email; a hidden trap field for bots) → `reportAd()`. Client.
- `ad-actions.tsx` — `AdActions`: Copy share link / Stop sharing, Rename, Duplicate, Delete on
  `/app/ads/<id>` (actions in `src/app/(dashboard)/app/ads/[adId]/actions.ts`). Client.
- `library-card.tsx` — `LibraryCard`: one ad in `/app/ads` (poster, plays muted on hover /
  focus, state badge, "Shared"). Client.
- `library-filters.tsx` — `LibraryFilters`: search + product / language / tier / date / sort,
  written to the address with `adFiltersQuery()`. Client.
- `translate-ad.tsx` — `TranslateAd`: the Translate button + dialog on a finished version
  (language + voice → the text model's translation, free → edit with live timing → make it,
  the lip-sync price). Actions `translateScript` / `makeTranslation`. Client.
- `library-live.tsx` — `LibraryLive`: while an ad renders, reloads the library on Realtime
  changes to the workspace's ads. Client.
