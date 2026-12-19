# supabase/migrations

SQL files that build the database, applied in order (oldest first) with `npm run db:push`
(step-by-step guide: DOCUMENTATION.md, section 4 "Database setup").

| File                                     | What it creates                                                                                                                                                                                                                                 |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `20261217120000_accounts.sql`            | profiles, workspaces, workspace_members, RLS helper functions, sign-up trigger                                                                                                                                                                  |
| `20261217120100_brand_and_catalog.sql`   | brand_kits, products, product_images, presenters, voices                                                                                                                                                                                        |
| `20261217120200_models_ads_jobs.sql`     | models, ad_projects, ad_variants, jobs, render_tasks                                                                                                                                                                                            |
| `20261217120300_credits_and_billing.sql` | plans, subscriptions, payments, credit_ledger, workspace_credit_balance view                                                                                                                                                                    |
| `20261217120400_compliance.sql`          | declarations, reports, audit_log                                                                                                                                                                                                                |
| `20261217130000_onboarding.sql`          | profile role + onboarded flag, workspace category, `complete_onboarding()`                                                                                                                                                                      |
| `20261217140000_realtime_credits.sql`    | sends new credit_ledger rows to the browser (live credit balance)                                                                                                                                                                               |
| `20261217150000_credit_functions.sql`    | credit functions (balance, reserve, commit, refund, grant, trial), first models                                                                                                                                                                 |
| `20261217160000_ad_tier_presets.sql`     | ad_tier_presets: presenter / voice / B-roll model per tier (rows: `npm run db:seed-models`)                                                                                                                                                     |
| `20261217170000_job_system.sql`          | `start_job()`, `finish_job()` (status + credits exactly once), jobs in Realtime                                                                                                                                                                 |
| `20261218051455_brand_kit_editor.sql`    | brand_kits: dark logo, accent colour, CTA, end-card style, Instagram, tone checks; `set_default_brand_kit()`                                                                                                                                    |
| `20261218065422_product_import.sql`      | products: brand, benefits, target customer, pain points, any 3-letter currency; `save_product_images()`                                                                                                                                         |
| `20261218091327_presenter_library.sql`   | presenters: region, ethnicity, setting, vibe, generation prompt (hidden); `presenter_favorites`                                                                                                                                                 |
| `20261218104157_voice_library.sql`       | voices: model, style, language boost, sample text; unique per provider + voice id + language                                                                                                                                                    |
| `20261218152108_ad_drafts.sql`           | ad_projects.settings (create-ad wizard choices: drafts + started ads), index for newest drafts                                                                                                                                                  |
| `20261218161516_ad_generation.sql`       | jobs.ad_project_id / step / waiting (one live job per step), render_tasks.ad_project_id (one per ad + format), trigger: render tasks → ad status                                                                                                |
| `20261218165522_render_worker.sql`       | render_tasks heartbeat / retry / poster / length + claim, heartbeat, finish (2 retries), release functions for the render worker (service role only)                                                                                            |
| `20261218175756_captions.sql`            | model type `transcription`, job kind `transcript`; caption lines saved per render (`render_tasks.captions` → `ad_variants.captions`), `caption_rerenders`, `rerender_ad_captions()` (service role only)                                         |
| `20261219034330_ad_library.sql`          | `ad_projects.share_id` (public share link id: 20–64 base64url letters, unique)                                                                                                                                                                  |
| `20261219043854_ad_translations.sql`     | `render_tasks.kind` (`render` / `lipsync_prep`, unique per ad, kind and format); the ad's status follows only `render` tasks; caption re-renders skip the cut; a translation needs its version, one per language                                |
| `20261219065658_image_studio.sql`        | model types `background_removal` / `upscale` / `animation`, one model row per endpoint and type; `studio_images` (the image studio gallery, RLS: members read / delete, Realtime) + a trigger on `jobs` that fills items in when their job ends |
| `20261219101816_safety.sql`              | model types `safety_check` / `frame_extract`; `reports.reporter_ip_hash` / `share_id` + `file_ad_report()` ("Report this ad" from share pages, limits; service role only); index for moderation blocks in `audit_log`                           |
| `20261219144837_trial_limits.sql`        | `trial_claims` (free trials given: keyed hashes of email / Google account / IP; server only) + `complete_onboarding()` replaced (one trial per person, a few per IP a day, returns the trial result)                                            |

Rules:

- Never edit a migration that has already been pushed. Add a new file instead:
  `npx supabase migration new <short_name>`.
- Every new table: enable Row Level Security, add policies and explicit grants in the same file.
- After pushing, regenerate the TypeScript types: `npm run db:types`.
- Credits change only through the functions in `20261217150000_credit_functions.sql`
  (called from `src/server/credits.ts`). Balance = sum of the credit ledger.
- Jobs change status only through `start_job` / `finish_job` in `20261217170000_job_system.sql`
  (called from `src/server/jobs.ts`); `finish_job` commits or refunds the credits in the same step.
- Product photos are kept / reordered / dropped only through `save_product_images()` in
  `20261218065422_product_import.sql` (it returns the dropped files' keys so they can be deleted in R2).
- Tests for them: `supabase/tests/credits.test.sql`, `catalog.test.sql`, `jobs.test.sql`,
  `brand_kits.test.sql`, `products.test.sql`, `presenters.test.sql` and `voices.test.sql` (`npm run db:test`).
- The `models` and `ad_tier_presets` rows come from `scripts/seed-models.ts` (`npm run db:seed-models`).
