# CLAUDE.md — Project Brief (YourBrand)

This is the permanent brief for this project. Read it before every task.

---

## 1. Product

YourBrand is an **AI UGC video ad platform for D2C brands**.

A brand pastes a product link or uploads product photos, picks an AI presenter, a language and a hook style, and gets ready-to-run **15–30 second vertical video ads** (9:16, 4:5, 1:1) with captions and several variations for A/B testing. It also makes **product images**.

- **Target:** Indian D2C brands first (beauty, skincare, fashion, food, gadgets), then abroad in USD.
- **Edge vs Arcads / MakeUGC / Creatify:**
  - Much lower price per ad
  - Indian presenters
  - English + Hindi + Hinglish (later Tamil, Telugu, Bengali, Marathi)
  - INR pricing
  - Indian festival templates (Diwali sale, Holi offer, wedding season)

---

## 2. Business model

We do **NOT** run GPUs. We resell AI models from **fal.ai** and **Prodia** via their APIs and sell **credits**. Users buy plans; every generation spends credits.

---

## 3. Plans (monthly)

| Plan       | Price (INR / USD) | Credits           | Approx. standard ads                |
| ---------- | ----------------- | ----------------- | ----------------------------------- |
| Starter    | ₹1,999 / $29      | 2,000             | ~10                                 |
| Growth     | ₹4,999 / $79      | 5,500             | ~27                                 |
| Agency     | ₹9,999 / $149     | 12,000            | ~60                                 |
| Free trial | Free              | 600 trial credits | 3 (watermarked, standard tier only) |

---

## 4. What we sell (credits) and our approximate cost

| Product                     | What it uses                                                                  | Our cost | Credits |
| --------------------------- | ----------------------------------------------------------------------------- | -------- | ------- |
| Standard ad 20s             | H3 Max Lip Sync 480p presenter + MiniMax voice + two Kling 3.0 Standard clips | ~₹164    | 200     |
| HD ad 20s                   | Kling AI Avatar v2 Standard + same B-roll                                     | ~₹175    | 400     |
| Premium ad 20s              | Kling AI Avatar v2 Pro + two Kling 3.0 clips                                  | ~₹335    | 1,000   |
| Extra hook variation        | New first 5s                                                                  | ₹10–30   | 50      |
| Product image set           | 4 images, Seedream 4.5                                                        | ~₹15     | 40      |
| Same ad in another language | Kling LipSync + new voice                                                     | ~₹10     | 50      |

---

## 5. AI models

All via **fal.ai** unless noted.
**ALWAYS verify current endpoint IDs and prices in the fal docs before coding — they change.**

- **Talking avatars:**
  - `minimax/h3-max/lip-sync/image-to-video` (H3 Max Lip Sync, Standard tier, sent at `480P`) — $0.05/s at 480p, ×1.2 for audio over 15 s; needs **at least 5 s of audio** (short hooks are padded with silence by `src/server/presenter-audio.ts`) (checked 2026-12-24; replaced `fal-ai/flashtalk`, deprecated on fal 2026-12-17, now switched off)
  - `fal-ai/kling-video/ai-avatar/v2/standard` — $0.0562/s
  - `fal-ai/kling-video/ai-avatar/v2/pro` — $0.115/s
  - `fal-ai/bytedance/omnihuman/v1.5` — $0.16/s
- **Lip-sync re-voice:** `fal-ai/kling-video/lipsync/audio-to-video` — $0.014 per input-video second, rounded up to 5 s; video clips of 2–10 s (720–1920 px), audio 2–60 s; about 12 min per request; what it does when audio and video lengths differ is not documented (checked 2026-12-19; the old note said per 5 s)
- **Voice:** MiniMax Speech 2.8 Turbo on fal — $0.06 per 1,000 characters
- **Speech-to-text (caption word timings):** `fal-ai/elevenlabs/speech-to-text/scribe-v2` — $0.008 per audio minute, word start/end times (checked 2026-12-18; Hindi language code not listed on fal: unverified)
- **B-roll video:** Kling 3.0 (fal; Standard $0.084/s for Standard + HD ads, Pro $0.112/s for Premium, audio off). Seedance 2.0 Fast (`bytedance/seedance-2.0/fast/image-to-video`, $0.2419/s at 720p) was dropped on 2026-12-17: too expensive. Costs in §4 updated the same day (at ~₹88/$).
- **Images:** Seedream 4.5 (fal), FLUX family (fal)
- **Image tools:** background remove `fal-ai/bria/background/remove` ($0.018/image without a prompt), upscale `fal-ai/seedvr/upscale/image` ($0.001/megapixel); "Animate this image" = Kling 3.0 Standard image-to-video (checked 2026-12-19)
- **Output safety check:** `fal-ai/x-ailab/nsfw` ($0.001/image, up to 10 per request) + `fal-ai/ffmpeg-api/extract-frame` ($0.0002/s, a video's middle frame) (checked 2026-12-19)
- **Cheap draft video:** Wan 2.2 Lightning (**Prodia**)
- **Scripts / hooks:** a cheap text model via **OpenRouter** (OpenAI-compatible API)

> Model IDs, costs and credit prices live in the database **`models` table**, never hard-coded in the UI.

---

## 6. Tech stack

- **Web app:** Next.js (App Router, TypeScript, Server Actions / Route Handlers), Tailwind CSS, shadcn/ui, Framer Motion, lucide-react icons
- **Supabase:** Auth (Google + email OTP), Postgres with Row Level Security, Realtime for live job status
- **Storage:** Cloudflare R2 (S3-compatible) for all generated files. Provider URLs are copied to R2 because they expire.
- **Render worker:** separate Node.js service in `/worker` with FFmpeg, deployed on Railway with Docker. It assembles presenter + B-roll + captions + logo + music + end card.
- **Other services:** Upstash Redis (rate limits), Resend (email), Sentry (errors), PostHog (analytics)
- **Payments:** NOT decided yet. Build a **provider-agnostic billing layer**; integrate a provider later.
- **Hosting:** Vercel (web) + Railway (worker)

---

## 7. Architecture rules

1. **The Generate API never waits for a video.** It checks moderation, reserves credits, submits the job to the provider with a webhook URL, and returns a job id.
2. **The webhook receiver** verifies the request, marks the job done, copies the file to R2, and refunds credits automatically if the job failed.
3. **Credits use a ledger** (one row per top-up, reserve, spend, refund). Balance = sum of ledger. All credit changes happen inside Postgres functions (atomic).
4. **API keys only on the server.** Never expose secrets to the browser.
5. **Every AI output is labelled as AI-generated** in its metadata, and users accept an AI-content declaration at signup (India IT Rules 2026). Presenters are AI-generated faces only — never a real person without signed consent.
6. **The script generator must avoid** fake personal testimonials ("I used this for 30 days"), medical claims and income claims.

**Database rules (built in Prompt 13):**

- Schema changes only as new files in `supabase/migrations/` (`npx supabase migration new <name>`); never edit a pushed migration. Every new table gets RLS + explicit grants in the same file, then run `npm run db:types`.
- Workspace data is protected by RLS via `is_workspace_member()` / `has_workspace_role()`. Credits, jobs, models, payments are written only by trusted server code with the admin (service-role) client.
- `models`, `jobs`, `payments`, `reports`, `presenters` hide some columns from users: select columns by name, never `select('*')`, from user-facing clients.

**Auth rules (built in Prompt 14):**

- Route protection lives in `src/proxy.ts` (Next 16's middleware) + `protectedPrefixes` in `src/lib/redirects.ts`; keep both in sync. The proxy is only a quick check: every signed-in page calls `requireOnboardedUser()` (`src/server/account.ts`) inside `<Suspense>`.
- Redirect targets from the URL (`?next=`) always go through `safeNextPath()`. Sign-in texts and onboarding choices live in `config/onboarding.ts`; auth routes in `siteConfig.auth`.
- Anything that adds credits or creates workspaces runs in a Postgres function called with the admin client from a server action (see `complete_onboarding`).

**App rules (built in Prompt 15):**

- App sections, their order, phone tabs and the home checklist live in `config/app.ts` (`appNav`, `appHref()`, `appTitle()`); ad templates in `config/templates.ts`. Never hard-code an `/app/...` link.
- New app pages: `PageContainer` + `PageHeader`, data from `src/server/dashboard.ts` (start with `getAppContext()`) inside `<Suspense>` with a matching skeleton from `skeletons.tsx`, and an `EmptyState` when there is no data. Export `metadata` with `title: appTitle(...)`.
- Live data in the browser: add the table to the `supabase_realtime` publication in a migration, and call `await supabase.realtime.setAuth()` before subscribing (see `CreditPill`).

**Credit rules (built in Prompt 16):**

- Change credits only through `src/server/credits.ts` (Postgres functions `reserve_credits`, `commit_credits`, `refund_credits`, `grant_credits`; service role only) — never insert into `credit_ledger` directly. Handle `CreditError` codes (e.g. `INSUFFICIENT_CREDITS`, `TRIAL_STANDARD_ONLY`).
- Prices of an ad order come from `estimateCredits()` (reads the `models` table); keep the seeded model credits equal to `creditCosts` in `config/pricing.ts`.
- Tests: `npm test` (Vitest, `*.test.ts` next to the code) and `npm run db:test` (`supabase/tests/*.sql`, always `begin … rollback`). Run both before saying a credit change is done.

**Model catalog rules (built in Prompt 17):**

- The catalog and the tier presets live in `scripts/seed-models.ts` → `npm run db:seed-models` (re-runnable, matched by slug / tier). Day-to-day changes (on / off, credits, cost, order, badge, presets) happen in `/admin/models` (logged); copy them into the seed file, which stops instead of undoing them (`--overwrite` to force). Never change models in the Supabase dashboard; document what was checked on the provider page and when.
- Read models only through `src/server/models.ts` (`getEnabledModels(type)`, `getTierPreset(tier)`); they never return our costs. A tier's price is its preset's presenter model `credits`.

**Provider rules (built in Prompt 18):**

- Call AI providers only through `src/lib/providers` (`getProvider(name)` → `submit` / `getStatus` / `getResult`; `generateJson` for text). Handle `ProviderError` (`retryable` = try again later).
- fal jobs report back by webhook (verify with `parseFalWebhook`); Prodia has no webhooks, so its jobs are polled. Files in that folder import with `.ts` endings and no `@/`, so `npm run providers:test` can run them.

**Storage rules (built in Prompt 19):**

- Files go to R2 only through `src/lib/r2.ts`; keys are built with `src/lib/uploads.ts` (`newUploadKey`, `storageKeys`) — the bucket layout is documented there. Store keys in the database, not URLs (`getPublicUrl(key)` when showing).
- Browser uploads: `<Uploader>` → `POST /api/uploads` (signed link) → `onUploaded` server action that checks `isUploadKeyOf()` + `getObjectInfo()` before saving. Upload limits live in `uploadKinds`. Pass `aiGenerated: true` when storing AI output.

**Job rules (built in Prompt 20):**

- Start AI work only with `createJob()` (`src/server/jobs.ts`); never insert into `jobs` or change a job's status directly. Jobs end only through the Postgres function `finish_job` (status + credits together, exactly once), reached via `handleFalWebhook` / `syncJob`.
- Webhook URLs carry a signed token (`jobWebhookUrl`); webhook routes check it plus the provider's signature and must stay idempotent. Prodia has no webhooks: the cron route `/api/cron/sync-jobs` (Bearer `CRON_SECRET`) finishes its jobs and rescues stuck ones.
- Show job progress in the browser with `useJobStatus(jobId)` (`src/lib/use-job-status.ts`).

**Text helper rules (built in Prompt 21):**

- Prompt help and text moderation go through `src/server/llm.ts` (`enhancePrompt(text, kind)`, `moderateText(text)` → `{ allowed, reasons }`); model from `OPENROUTER_MODEL`. New text tasks: add a helper there, or in a feature file like `scripts.ts`, on top of its exported `askJson()` (zod schema, retries), and send user text as `JSON.stringify(text)`, never as instructions.
- Limit user text to `LLM_MAX_INPUT_CHARS` in forms too.

**Brand kit rules (built in Prompt 22):**

- Brand-kit choices (caption fonts, CTA presets, end-card styles, tones, defaults, `MAX_BRAND_KITS`) live in `config/brand-kit.ts`. Tones and end-card styles are also checked by the database: change both (new migration). A new font also needs an entry in `src/components/brand-kit/caption-fonts.ts`.
- Change brand kits only through the actions in `src/app/(dashboard)/app/brand-kit/actions.ts`; switch the default only with `set_default_brand_kit()`. Link to a kit with `brandKitHref(id)`.
- Anything that draws an end card or caption (preview, render worker) uses `endCardLook()` / `captionHighlight()` from `src/lib/brand-kit.ts`, so they look the same everywhere.

**Product rules (built in Prompt 23):**

- Fetch any address a user gave us (or found on a page they gave us) only with `safeFetch()` from `src/server/safe-fetch.ts` (SSRF protection, time / size / redirect limits) — never plain `fetch()` or `uploadFromUrl()`.
- Product limits live in `config/products.ts` and are checked by the database too: change both (new migration). Change products only through the actions in `src/app/(dashboard)/app/products/actions.ts`; keep / reorder / drop photos only with `save_product_images()`. Link to a product with `productHref(id)`.
- New shop formats go in `src/lib/product-extract.ts` (no network there), each with a sample-page test. Store photos from a page only after `sniffImageType()` says JPG / PNG / WebP.
- Pages with an id in the address (`/app/.../[id]`) need every `usePathname()` in the `/app` layout inside `<Suspense>` (see `AppSidebar`).

**Presenter rules (built in Prompt 25):**

- Presenters are made only by `npm run presenters:generate` (`scripts/generate-presenters.ts`) from the invented people in `scripts/presenter-roster.ts`; prompts, fal models and prices live in `src/lib/presenter-generation.ts` (checked on fal, with the date). Every prompt keeps the "invented person, must not resemble any celebrity" lines. New presenters start hidden: a person checks every face, then `--publish`.
- The generator prints the estimated cost and asks for "yes" before spending. Never run it with `--yes` for the owner without asking.
- Presenter tags live in `config/presenters.ts` and are checked by the database too: change both (new migration). Favourites only through `setPresenterFavorite()`.

**Voice rules (built in Prompt 26):**

- Text to speech only through `synthesize()` in `src/server/tts.ts` (it waits for fal via `runFal()`, so never call it from a credit-spending click; that goes through `createJob()`). Speed stays in `voiceSpeed` (0.9–1.15) from `config/voices.ts`.
- Voices come only from `npm run voices:seed` (`scripts/voice-catalog.ts`, MiniMax voice ids spelled exactly as MiniMax lists them). New voices start hidden: someone listens, then `--publish`. Styles and language boosts are checked by the database too: change both (new migration).
- Script time estimates take the chosen voice speed (`scriptTiming(..., speed)`).

**Script rules (built in Prompt 24):**

- Hook styles live in `config/hooks.ts`, languages / speaking speeds / ad lengths / script limits in `config/scripts.ts`. A new hook style needs a `guidance` line that keeps rule 6 (no fake testimonials, medical or income claims).
- Write ad scripts only through `src/server/scripts.ts` (`generateScripts`, `regenerateHook`): every result goes through `moderateText()` and is rewritten once if flagged. Never invent offers, discounts or deadlines; only pass the user's own `offer`.
- Speaking time comes only from `src/lib/script-timing.ts` (server word targets and the live editor use the same numbers). Link to the create-ad wizard with `createAdHref({ product, template })`.

**Create-ad rules (built in Prompt 27):**

- The wizard's steps, caption styles, music moods, formats and hook-variation limits live in `config/ad-style.ts`. A draft is an `ad_projects` row (status `draft`) whose `settings` follow `adDraftSchema` in `src/lib/ad-draft.ts`: add a new choice there with a `.catch()` default, so old drafts still open. Read drafts only with `readAdDraft()`.
- Change drafts only through `saveDraft` / `deleteDraft` (`src/app/(dashboard)/app/create/draft-actions.ts` → `src/server/drafts.ts`). Start an ad only through `generateAd` → `startAdGeneration()` (`src/server/orchestrator.ts`), which re-checks everything on the server (never trust the browser's draft) and creates `ad_variants` with the admin client.
- Prices shown in the wizard come from the models table (`getCreditPrices()` / `estimateCredits()` via `priceDraft`); trial workspaces are always Standard + watermarked. Link to an ad with `adHref(id)`, to a draft with `createAdHref({ draft })`.

**Ad generation rules (built in Prompt 28):**

- An ad's AI work goes only through `src/server/orchestrator.ts` (`startAdGeneration`, `advanceAd`, `retryVariant`). Steps and their names live in `src/lib/ad-plan.ts` (`stepNames`; the body is made once per project, each hook per ad); a job of a step carries `ad_project_id` + `step`, and the database allows one live job per step.
- Credits of an ad are held per step up front (`creditsPerStep`, adds up to the ad's price); a failed step refunds only itself (`finish_job`). Jobs that must wait use `prepareJob()` then `submitJob()`; never send a waiting job any other way.
- What each fal model is sent lives in `src/lib/generation-inputs.ts` (checked on fal, with the date); a new presenter or B-roll model needs an entry there and a test. The worker's input is `RenderTaskInput` (`version`): change it together with `/worker`.
- `advanceAd()` must stay idempotent (it runs from webhooks via `after()` and from the cron). Ad status after render tasks exist is set only by the `render_tasks` trigger. Stage times for the estimate live in `config/generation.ts`.

**Render worker rules (built in Prompt 29):**

- The worker (`/worker`) is its own package (own `package.json`, `npm run worker:test` / `worker:typecheck` / `worker:sample` from the root). It takes tasks only through `claim_render_task` / `heartbeat_render_task` / `finish_render_task` / `release_render_task` (service role); never update `render_tasks` from the worker directly. Retries (max 3 attempts) are decided by the database.
- The worker reuses `src/lib/brand-kit.ts` (end card look), `src/lib/uploads.ts` (`storageKeys`), `src/lib/generation-inputs.ts` (`RenderTaskInput`) and `config/brand-kit.ts`: keep these free of Next.js / `server-only` imports. Its FFmpeg commands are pure functions in `worker/src/render/filters.ts` with tests; check a change with `npm run worker:sample` and look at the frames.
- Every output carries AI metadata (`ai_generated=true` tags + R2 metadata) and the visible "AI-generated" label; trial ads carry `watermarkText`. The app learns about finished tasks through `POST /api/worker/callback` (Bearer `WORKER_SECRET`, reads the task from the database, idempotent).
- The owner said not to run Docker on this computer: test the worker with Node + FFmpeg directly; the Dockerfile is for Railway's build.

**Caption rules (built in Prompt 30):**

- Word timings come from the optional "words" step after each voice-over (`stepNames.bodyWords` / `hookWords`, job kind `transcript`, the first enabled `transcription` model). It never fails an ad: if it fails, the worker estimates timing. Its input is `transcriptInput()`, its result `jobWords()` (`src/lib/generation-inputs.ts`).
- The 5 caption styles are drawn only in `worker/src/render/caption-styles.ts` (ids from `captionStyles` in `config/ad-style.ts`); everything on the video stays inside `safeArea()` (`worker/src/render/safe-zones.ts`). Check a change with `npm run worker:sample -- --all-styles` and look at the frames.
- Caption fonts are files in `worker/assets/fonts` (OFL, licences beside them) listed in `worker/src/render/fonts.ts`; a new brand-kit font needs its file there too (the worker won't type-check without it). Emoji pictures: `worker/assets/emoji`, made by `npm run emoji` (in `/worker`) from `emojiRules`; the keywords never add claims.
- Caption edits go only through `editAdCaptions()` (`src/server/captions.ts`: text check, then `rerender_ad_captions()`): no AI, no credits, at most `captionEdits.maxRerenders` per ad. Every render uploads new file names and deletes the previous ones (R2 files are cached as immutable).

**Variation and A/B pack rules (built in Prompt 31):**

- New hooks on a finished ad go only through `orderHookVariations()` (`src/server/variations.ts`: text check, repeats, `moreVariations` limits in `config/ad-style.ts`, credits) → `addHookVariations()` in the orchestrator, which makes only the new hooks' own steps (the body, B-roll and timings are reused) at the tier's extra-hook price (`credits_per_hook`). Never re-make the shared steps for a variation.
- The script writer's request for a product comes only from `buildScriptRequest()` (`src/server/script-request.ts`), so the wizard and the ad page write with the same facts.
- A/B pack names and CSV live in `src/lib/ab-pack.ts` (hook numbers = the order on the ad page, main ad = hook 1); the ZIP is streamed by `GET /api/ads/[adId]/ab-pack` with `zipStream()` (`src/lib/zip-stream.ts`), reading through the user's own Supabase client (RLS) and never holding a whole pack in memory. Link to it with `abPackHref(id)`.

**Ad library rules (built in Prompt 32):**

- `/app/ads` lists ad projects through `listLibraryAds()` (`src/server/ad-library.ts`); its filters live in the address and are read only with `readAdFilters()` / written with `adFiltersQuery()` (`src/lib/ad-library.ts`, choices in `config/ad-library.ts`). Search text goes through `likePattern()` / `filterValue()`, never straight into a filter string.
- Share, rename, duplicate and delete a started ad only through `src/server/ads.ts`. Share ids come only from `newShareId()` (checked by the database too). Delete refuses while anything is being made, deletes the rows first, then the ad's R2 folders with `deletePrefix()`; jobs stay for the credit history.
- The public `/v/[shareId]` page reads only through `getSharedAd()` (`src/server/shared-ads.ts`, service role): finished videos and the product's name, never the team's ad name, script or costs. It stays `noindex` and out of the sitemap.
- Number and name an ad's versions only with `orderVersions()` / `versionLabel()` (`src/lib/versions.ts`): the ad page, A/B pack and share page must agree.
- Play videos with `AdPlayer` (`src/components/ads/ad-player.tsx`); build file addresses in the browser with `mediaUrl()` / `outputUrls()` (`src/lib/media-url.ts`) from the `mediaBaseOrNull()` the page passes down. Single downloads go through `/api/ads/[adId]/download` (`videoDownloadHref()`), named like the A/B pack (`src/server/ad-files.ts`).

**Translation rules (built in Prompt 33):**

- Translate a version only through `translateAdScript()` / `orderTranslation()` (`src/server/translations.ts`: moderation, limits, credits) → `addTranslation()` in the orchestrator. A translation is an `ad_variants` row (`kind = 'translation'`, `parent_variant_id` = its version, one per language: checked by the database) whose `script` is `"body\n\ncta"`. Its price is the enabled `lipsync` model's `credits`, held per step like an ad.
- Its steps are `tr:<id>:hook|body:voice|words|lipsync:<n>` (`translationSteps`, `src/lib/ad-plan.ts`); piece counts are fixed when it is ordered (`lipsyncPieceCount`). Lip-sync pieces wait for the worker's `lipsync_prep` render task (its output is the `pieces.json` list), never for another job. Every piece sent to fal has a video and an audio of exactly the same length (fal doesn't document mismatches): change piece rules only in `src/lib/lipsync.ts` and `worker/src/render/lipsync.ts`, and check them with real FFmpeg.
- `render_tasks.kind`: only `render` tasks drive an ad's status and caption re-renders; filter by kind wherever render tasks are read. Translations reuse the original's presenter clips and B-roll; never re-make the shared steps for one.
- Script languages come from `config/scripts.ts` (`scriptLanguages`; Tamil / Telugu / Bengali / Marathi are `upcomingLanguages`, shown as "coming soon" until they have voices and writing rules).

**Safety rules (built in Prompt 36):**

- Check user (and model-written) text only through `checkText()` in `src/server/moderation.ts` (moderateText + a polite `blockedMessage()` + an `audit_log` row): every new place where text becomes a script, prompt, caption or product detail needs it. If the check can't run, refuse (`moderationUnavailable`), never use unchecked text. `checkModeration()` in `createJob` checks every image / video job prompt.
- Nothing generated is shown before the output check (`src/server/output-safety.ts`): image jobs and studio videos in `completeJob()` (blocked → files deleted, job failed, credits refunded); finished ads through the worker's `POST /api/worker/safety-check` before `finish_render_task` (blocked → no retries). A new job kind that makes pictures or videos for users must be added to `safetyTargets()` (`src/lib/moderation.ts`).
- Every download carries the AI note inside the file (`withAiMetadata()`: PNG / JPEG / MP4; the worker's FFmpeg tags for ads). The visible label is the draft's `aiLabel` (default from `visibleAiLabelDefault()`, `config/safety.ts`), sent as `RenderTaskInput.visibleAiLabel`.
- Public reports only through `reportAd()` → `fileShareReport()` → `file_ad_report()` (limits, IP stored as a keyed hash only); report reasons in `config/safety.ts` must match the database enum `report_reason`. Emails only through `sendEmail()` (`src/lib/email.ts`, Resend; `EMAIL_FROM`, `ADMIN_EMAIL`).
- Custom presenters stay off ("Coming soon with consent verification", `customPresenters` in `config/safety.ts`) until consent verification exists; never add a presenter upload.

**Abuse limit rules (built in Prompt 37):**

- Every new action that spends credits, calls the text model, reads a user's link or hands out an upload URL starts with `slowDownFor(action)` (`src/server/rate-limit.ts`; routes: `slowDown(action, { userId, workspaceId })` → 429 + `Retry-After`) and returns its message as the error. Numbers live only in `config/limits.ts` (per plan, per IP); messages come from `slowDownMessage()` (`src/lib/rate-limit.ts`). Never put raw IPs or emails into Redis keys.
- The visitor's IP comes only from `requestIp()`, and stored fingerprints only from `keyedHash(purpose, value)` (`src/server/visitor.ts`, HMAC with `WEBHOOK_SECRET`: never change that secret once there are users).
- Sign-up: disposable emails are refused with `isDisposableEmail()` (`src/lib/email-rules.ts`) when a code is sent and at onboarding. Free trials are given only by `complete_onboarding()` (one per `normalizeEmail()` hash and Google account, `trialLimits.perIpPerDay` per IP; table `trial_claims`, server only).
- The email sign-in form sends a Turnstile token (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`) as `captchaToken`; Supabase checks it (its CAPTCHA setting holds the secret). Set both together.

**Billing rules (built in Prompt 38):**

- Billing never names a payment company outside `src/server/billing/`: pages and actions use `getPaymentProvider()` (`createCheckout` / `handleWebhook` / `cancelSubscription` / `getPortalUrl`). A new company = a new `PaymentProvider` file + `paymentProviderId` in `config/billing.ts` (ask first: paid service). Today it is `"manual"`: buy buttons show the "Payments coming soon" contact box, and the admin records UPI payments at `/admin/billing`.
- Payments, plans and paid credits are written only by `src/server/billing/records.ts` (Postgres functions `record_plan_payment`, `record_topup_payment`, `cancel_subscription`; idempotent per provider + payment reference). Plans come from `config/pricing.ts` (synced into `plans` on use); top-up packs and how long credits last (`topUpPacks`, `creditValidity`) live there too, and the Terms / Refund Policy / pricing FAQ read `creditValidity`: change the rule in one place.
- Credit rows that add credits may carry `expires_at` (plan credits: period end + `planRolloverMonths`; top-ups: `topUpMonths`; trial: set by the database; admin bonuses: none). Expiry is only `expire_credits()` (oldest-expiring used first), run by the daily `/api/cron/billing` and before each payment; dates come from `src/lib/billing.ts`.
- Admin pages call `requireAdmin()` (`src/server/admin.ts`: emails in `ADMIN_EMAILS`, else `ADMIN_EMAIL`; 404 otherwise) inside `<Suspense>`, and every admin action calls it again. Cron routes check `isCronRequest()` (`src/server/cron-auth.ts`).
- The live balance in the browser comes from `useLiveCredits()` (give each user of it its own `name`); the low-credit threshold is `lowCreditThreshold` in `config/billing.ts`.

**Admin panel rules (built in Prompt 40):**

- `/admin` pages: `requireAdmin()` inside `<Suspense>`, data from `src/server/admin-*.ts` (admin client, columns by name), links with `adminHref()` and sections in `adminNav` (`config/admin.ts`, with the ₹ rate `usdToInr` and `stuckAfterMinutes`). Never hard-code an `/admin/...` link.
- Every admin action: `requireAdmin()` first, zod, then the change through the existing server code (credits through Postgres functions, jobs through `syncJob` / `failJob` / `retryVariant`, refunds of finished jobs through `admin_refund_job()`), then `logAdminAction()` (`src/server/admin-audit.ts`, a new `AdminAction` name `admin.<thing>`) unless the database function already logs with the admin as actor. Return `AdminResult` via `adminProblem()`.
- Suspension: `suspendUser()` / `unsuspendUser()` only (Supabase ban + `profiles.suspended_at`); `requireOnboardedUser()` sends suspended people to `siteConfig.auth.suspended`. Admins can't be suspended.
- Every job saves `cost_estimate_usd` (`prepareJob` `units` = how much of the model's unit it uses); a new job type must pass its units. The overview's provider cost is `jobs.cost_usd` (provider price, else the estimate). Overview maths live in `src/lib/admin-stats.ts` (tested).
- Charts: `DailyChart` (`src/components/admin/daily-chart.tsx`): one axis, at most two series of the same unit, colours `chart-1` / `chart-2` (validated on our dark surface), a table view.

**Email rules (built in Prompt 39):**

- Product emails go only through `queueEmail()` (`src/server/email-queue.ts`): it saves an `email_outbox` row with a unique key and sends after the response; it never throws, so never wrap it in logic that depends on it. Each email needs a stable, unique `key` (e.g. `plan-activated:<payment id>:<user>`). Bulk emails use `deliver: "later"` (the crons send them). Only one-off admin tests call `sendEmail()` directly.
- When an email fires lives in `src/server/notifications.ts` (`sendWelcomeEmail`, `notifyAdFinished`, `notifyLowCredits`, `notifyPlanActivated`, `queueMonthlySummaries`); call these from the main flow, never block on email.
- Templates live in `src/emails/` (React Email from the `react-email` package; `@react-email/components` is deprecated). A new template: its file, an entry in `src/emails/index.tsx` (zod props schema, category, subject), a sample in `samples.ts`. Email colours come only from `src/emails/theme.ts` (email apps can't read CSS variables); inline styles; texts never promise a refund that didn't happen.
- Switches people can turn off live in `config/emails.ts` (`emailCategories`) and the `email_preferences` table (change both, new migration). Every switchable email gets the signed unsubscribe link + List-Unsubscribe headers (done by `deliverEmail`); account emails (welcome, plan / payment) have no switch.

**Ad template rules (built in Prompt 35):**

- Ad templates (recipes) live only in `config/templates.ts`; a recipe's choices must be valid ids from `config/hooks.ts`, `config/brand-kit.ts` (tones, end-card text ≤ `CTA_MAX_LENGTH`) and `config/ad-style.ts` (the test checks it). Recipes keep rule 6: no medical / body / income claims, no fake testimonials, never an invented discount, deadline or stock number; set `offer` only where the template is the offer itself (COD, free delivery) and say "only if true" in its `note`.
- Trending / season logic and the prefill only through `src/lib/templates.ts` (`seasonInfo`, `trendingTemplates`, `homeTemplates`, `templateDraft`), with today from `indiaToday()` after reading the session. Lunar-calendar festivals use approximate dates per year: add next year's every year, never show them as exact dates.
- A template's B-roll directions are read on the server by `draft.template` (orchestrator), never from the browser. The draft's `endCardText` is moderated with the script in `generateAd` and reaches the worker as `RenderTaskInput.endCardText`.

**Image studio rules (built in Prompt 34):**

- Scene presets, shapes, set size, tool limits, animate lengths and the editor's formats live in `config/images.ts`; presets and shapes are checked by the database too: change both (new migration). Prompts only from `scenePrompt()` (`src/lib/image-prompts.ts`): keep the product as in the photos, no added text, the invented-person line, user notes quoted.
- Start studio AI work only through `src/server/images.ts` (`orderImageSet`, `runImageTool`, `animateImage`): `prepareJob()` → save `studio_images` rows with the job id → `submitJob()`. Rows are filled in only by the `jobs` trigger (`sync_studio_images_from_job`): never update a studio item's status / file by hand. Prices are the models' `credits` (`getStudioPrices()`); a model's inputs live in `src/lib/generation-inputs.ts` (`studioEndpoints`).
- One model row per endpoint and type: reuse an endpoint for a new purpose with its own type and price (e.g. `kling-3.0-standard-animate`, type `animation`).
- "Use as B-roll" copies the image into the product's photos only through `addPhotoFromGallery` (products/actions.ts). Creatives are saved only through `saveCreative()` (upload kind `creative`, text moderated). Downloads go through `/api/images/[id]/download` (`imageDownloadHref()`), which writes the AI note into the file (`withAiMetadata()`); the creative editor always draws the "AI-generated" label. Link to the editor with `creativeHref(id)`.

**Polish rules (built in Prompt 41):**

- Every action says how it went with a toast (`sonner`). Server actions return values (`{ href }` to open a page, `{ ok: true }`, `{ error }`), never `redirect()`: the button opens the page, shows the toast or undoes the change.
- Renames, likes and deletes are optimistic: change the screen first, undo it with an error toast if the action fails. Deletes: `router.push(list)`, then `removeOptimistically(id, action)` (`src/lib/optimistic-removals.ts`); the list renders its items as `<RemovableItem id>`.
- App pages use `PageContainer` (has the page transition), `PageHeader` / `PageTitle`, `SectionHeading`, `SectionLink`, `BackLink` (`page-header.tsx`), `filterChipClass()` and `<Reveal fallback={<MySkeleton />}>` instead of `<Suspense>` around page content, with a skeleton of the same boxes in `skeletons.tsx`: change a page's layout and its skeleton together. Links that open one item get `transitionTypes={goDeeper}`.
- Cards you can open: `card-hover` (+ `group` and `card-zoom` on the picture). Fixed bars get a unique `anchored-[name]`. Changing credit numbers: `<AnimatedNumber>` / `<LiveCredits>`.
- Command palette words and actions live in `config/commands.ts`; sections and templates appear by themselves. Wizard keys: `wizardShortcut()` (`src/lib/shortcuts.ts`) + `wizardShortcutList`. A shortcut never spends credits or deletes anything.
- Everything that moves stops for reduced motion (safety net in `globals.css`; JavaScript animations check it themselves).

**Mobile rules (built in Prompt 42):**

- Check every new page at 360, 390 and 768 px: no sideways scrolling. Anything you can tap is at least 44px on touch: use the shared components, or `touch:` (`globals.css`), e.g. `h-9 touch:h-11`, `size-8 touch:size-11`, links `touch:min-h-11`. Only links inside a sentence are exempt. A changed height changes its skeleton too.
- Dialogs: only `DialogContent` (a bottom sheet below `sm`, with its own max height and scrolling: don't add `max-h` / `overflow`), widths as `sm:max-w-*`, buttons in `DialogFooter` (stays in view). Page actions that must stay in reach: `sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))]` with `lg:bottom-4`, the main button `max-sm:flex-1`, and say why it is disabled.
- Muted previews: only `LazyVideo` (phones and mobile data: one at a time; data saver: none; rules in `src/lib/video-rules.ts`). Videos to watch: only `VideoPlayer` (`src/components/ads/video-player.tsx`) inside a `relative` box. Hover previews start only for `pointerType === "mouse"`.
- Slow networks: every wait shows something (button spinner, skeleton, `NavigationProgress` for links, `useConnection()` for offline / slow). Page errors use `LoadError` in an `error.tsx`.
- Plain values shared with server components never live in a `"use client"` file.

**Performance and accessibility rules (built in Prompt 43):**

- Browser code imports `publicEnv` from `@/lib/public-env` (plain checks), never `@/lib/env`; keep zod and other big libraries out of anything the landing page loads (check with `npx next analyze`). Big parts that appear only after a click (like the command palette's body) load with `next/dynamic`; parts visible on load stay normal imports (route splitting already separates pages).
- Animated elements are `m.div` (`import { m } from "motion/react"`; `LazyMotion strict` in `MotionProvider`), never `motion.div`. Above the fold use the CSS `animate-rise` class; the hero heading (the page's biggest text) is never animated or hidden at first.
- No `blur-*` glows or `backdrop-filter` on cards and chips (slow on phones): glows are `glow-blob` / `glow-blob-brand` (plain gradients), cards `glass` (no blur). Only bars that real content scrolls under keep `backdrop-blur`.
- Pictures use `next/image` (R2 files are allowed through `images.remotePatterns` in `next.config.ts`; local blob previews get `unoptimized`). Muted previews: `LazyVideo` fills its `relative` parent and shows its poster as a lazy `<Image>` (pass `sizes`); `VideoPlayer` posters from `/public` go through `posterSrc()`. Layouts that show R2 files render `<MediaPreconnect />`.
- Every showcase ad has a captions file (`public/showcase/<id>.vtt`, the test checks it) shown in the player as `<track kind="captions">`.
- Text colours are contrast-checked on our dark surfaces (`--muted-foreground`, `--danger`: at least 4.5:1, also on tinted glass); re-check with a contrast tool before changing a colour token. A link's accessible name must contain its visible words (no `aria-label` that replaces them; add hidden extras with `sr-only`). Headings never skip a level (`sr-only` headings are fine).
- Before saying a landing-page change is done, run Lighthouse on the production build (`npm run build && npm start`): Accessibility, Best Practices and SEO must stay at 100 on `/`.

---

**Analytics and error tracking rules (built in Prompt 44):**

- Product events only through `track()` (`src/server/analytics.ts`, server side, after the response, never throws); every event and its properties are typed in `AnalyticsEvents` (`config/analytics.ts`). Properties are ids, counts, tiers, model names: never names, emails, phone numbers, product links or user text. Code that runs more than once (webhooks, crons, `advanceAd`) passes a `once` key. Keep the event table and the funnel guide in `DOCUMENTATION.md` in step.
- Analytics only with consent: the cookie banner (`ConsentBanner`, words in `consentContent`) saves `analytics_consent` in the browser and `profiles.analytics_consent`; `track()` checks the profile, and PostHog in the browser (`src/lib/analytics-client.ts`) loads only after "Accept analytics". Never send analytics in another way, and never load posthog-js or Sentry in a normal import (they download when the browser is idle, from `src/instrumentation-client.ts`).
- Sentry settings live in `src/lib/sentry-options.ts` (`privateDataCollection`, `scrubReport`, `scrubBreadcrumb`), shared by the browser, the server and the worker: no tracing, no replay, no user data. A new kind of secret or personal data gets a rule in `src/lib/scrub.ts` with a test. Server errors that matter go to `console.error` (sent to Sentry); expected problems use `console.warn`.
- Addresses sent to PostHog keep only `keptQueryParams`; `cleanUrlProperties()` cleans every address in an event. PostHog feature flags, autocapture, session replay and surveys stay off (ask first: they record more about people).

**Testing rules (built in Prompt 45):**

- Every change keeps CI green (`.github/workflows/ci.yml`, every push): format, lint, typecheck, `npm test` (Vitest: `src/**/*.test.ts` and `config/**/*.test.ts`), worker typecheck + tests, the SQL tests on a fresh local Supabase, and Playwright (`e2e/`). New SQL test files are picked up by CI by themselves; add them to `db:test` too.
- End-to-end tests never call a real provider: outside calls go through `throughFakeServices()` (`src/lib/fake-services.ts`; `providerFetch`, `r2.ts`, `email.ts`, `safeFetch` and the fal client already do) to `e2e/fake-services.ts`. A new outside service needs both. `E2E_FAKE_SERVICES_URL` is test-only (local address, refused on Vercel): never put it in `.env.local` or Vercel, and never loosen its checks.
- The full flow (`e2e/ad-flow.spec.ts`) needs Docker, so it runs only on GitHub Actions (never Docker on the owner's computer); it skips itself unless `flowBlocker()` sees a local Supabase. Test data comes only from `npm run test:e2e:seed` (refuses non-local databases). Prefer roles and visible text (from `config/`) over CSS classes; a changed button label or flow step must be changed in `e2e/` too.
- Fixes for a red run are pushed to a branch and merged into `main` only when CI is green.

**Security rules (built in Prompt 46):**

- Signed-in users can call the database API directly: grant them only what the app does with their own client, and keep server-only writes on the admin client. Versions (`ad_variants`) and reports are never written by users; a started ad (`status <> 'draft'`) can only be renamed or shared by them (trigger `guard_ad_project_change`), so any other change to a started ad happens on the server. New user-written file-name columns get a "starts with `workspaces/<workspace_id>/`" check.
- Every new table is added to `supabase/tests/security.test.sql` with a row of test data (the cross-team read check covers every table with `workspace_id` by itself; tables keyed otherwise need their own check). Run it after every RLS change.
- Security headers live only in `src/lib/security-headers.ts` (CSP without nonces because of Cache Components; HSTS, `X-Frame-Options`, …). A new outside service the browser loads or calls must be added to the CSP there, with a test; check the browser console for CSP errors and Lighthouse Best Practices stays 100.
- Every text a finished video shows is checked by `checkText()` before credits are spent (script, end-card text and the kit's `endCardKitTexts()`); text checks count as `slowDownFor("script")`.
- Run `npm audit` (root and `worker/`) when adding packages; never apply a fix that downgrades a package's major version without asking. Accepted warnings are listed in DOCUMENTATION.md ("Security").

**Deployment rules (built in Prompt 47):**

- Production has its own Supabase project, R2 bucket, Redis and secrets. Its values live in `.env.production.local` (never committed), checked by `npm run prod:env-check` (`src/lib/production-env.ts`: add a rule there when a new setting can be wrong in production). Production commands are `prod:*` npm scripts that load only that file; migrations reach production only with `npx supabase db push --db-url …`, never by re-linking the CLI (the link is the development project, used by `db:test`).
- The site is on Vercel's free Hobby plan for now (non-commercial, crons once a day): `vercel.json` crons stay daily, and the render worker calls `/api/cron/sync-jobs` every 5 minutes (`worker/src/sync-jobs.ts`, enabled by its `CRON_SECRET`). Moving to Pro (required before taking payments): schedule `*/5 * * * *`, remove the worker's `CRON_SECRET`.
- The worker answers Railway's health check on `PORT` (`worker/src/health.ts`); keep calling `alive()` from any new long-running work in its loop. Railway settings live in its dashboard (config files are deprecated): keep `worker/README.md` and the guide in DOCUMENTATION.md ("Going live (production) — step by step") in step with any change.
- A change that needs a new setting, service or address on the live site gets its step in that guide.

**Beta program rules (built in Prompt 48):**

- Changelog entries live only in `config/changelog.ts` (newest first; every line true today; an entry's `id` never changes: "What's new" remembers it in `profiles.whats_new_seen`). Add one when something users can see ships. Launch tasks live in `LAUNCH.md`: tick them, add new ones there.
- Feedback goes only through `sendFeedback()` (`src/server/feedback.ts`: `slowDownFor("feedback")`, screenshot checked with `isUploadKeyOf()` + `getObjectInfo()`, admin client, email to `ADMIN_EMAIL` after the response). The `feedback`, `invite_codes`, `invite_redemptions`, `referral_codes`, `referrals` and `contact_messages` tables are server only.
- Contact-form messages go only through `sendContactMessage()` (`src/server/contact.ts`: `contactSchema`, the hidden trap field, `contactSlowDown()` per IP + sender with `contactLimits`, saved in `contact_messages`, then emailed to `ADMIN_EMAIL` with Reply-To = the visitor). Read them in `/admin/messages`. Admin emails are built inside `after()`, so a missing setting never turns a saved message into an error.
- Invite and referral credits are ledger type `bonus`, added only by `redeem_invite_code()` / `reward_referral()` (service role, through `src/server/invites.ts` / `src/server/referrals.ts`). Bonus credits never expire and keep the trial's limits (`has_trial_only()` ignores them); amounts live in `bonusCredits` (`config/pricing.ts`). A new place that lists credit-adding types (`trial`, `topup`, `grant`) must include `bonus`.
- Invite / referral links (`/invite/<code>`, `/r/<code>`, `handleBetaLink()`) only set a cookie; codes are used once at onboarding by `applySignupCodes()`. Referrals are recorded only for workspaces that got the free trial; rewards run from the render callback (`rewardReferralForAd()`, idempotent).

**Account data rules (top-10 item 6):**

- Delete an account only through `deleteAccount()` (`src/server/account-deletion.ts`): the Postgres function `delete_account()` (refuses while something is being made or when the person owns a team with other members; deletes free workspaces, closes paid ones keeping `payments` / `subscriptions` for tax law; logs `account.deleted`), then `deleteWorkspaceFiles()` (`src/lib/r2.ts`) per workspace, then the Supabase sign-in. Callers: `deleteMyAccount` (Settings, typed email) and `adminDeleteAccount` (`/admin/users`). Admins can't be deleted. A new table with a `workspace_id` or user id needs `on delete cascade` (or a line in `delete_account()`), and `account_deletion.test.sql` must still pass.
- "Download my data" is `GET /api/account/export` (`accountExportHref`, `slowDown("export")`): rows from `collectAccountExport()` (`src/server/account-export.ts`, admin client, only the person's own memberships, columns by name, never our costs or provider payloads), files from `exportFiles()` (`src/lib/account-export.ts`: only keys under the person's `workspaces/<id>/`). A new kind of user data goes into both. Words live in `config/account.ts`.

## 8. Design

- Dark premium, video-first, like Higgsfield / Arcads
- Near-black background, one electric accent colour plus a soft gradient
- Glassy cards, smooth Framer Motion animations, big bold headings
- Lots of autoplaying muted video
- Fully responsive (**mobile first** — most users are on phones) and accessible

**Design system rules (built in Prompt 3):**

- The brand name, tagline, support email and social links come from `config/site.ts` (`siteConfig`). Never type the brand name directly in a page.
- Colours come from the tokens in `src/app/globals.css` (`bg-surface`, `text-muted-foreground`, `bg-brand-gradient`, `glass`, …). No raw hex colours in components.
- Reuse components from `src/components/ui` and animations from `src/components/motion`. Review the look at `/design`.
- Add shadcn components with `npm run ui:add -- <name>` (it keeps our restyled components, fixes the `cn` import and removes unwanted packages).
- Landing-page copy lives in `config/landing.ts`; sample ads in `config/samples.ts` (files in `public/samples/`). Marketing claims (e.g. "~70% cheaper") must stay true and provable.
- Autoplaying video must be muted, lazy-loaded (only play on screen), pausable, and replaced by posters for reduced-motion users (see `LazyVideo` / `VideoWall`).
- Navigation and footer links live in `config/site.ts` (`siteConfig.nav`, `siteConfig.links`, `siteConfig.footer`, `siteConfig.auth`). Never hard-code a marketing link.
- Next.js 16 with Cache Components: don't call `new Date()` directly in a server component; put it in a `"use cache"` function (see `getCurrentYear` in the footer) or a client component.
- Plan prices, credits, credit costs and the free trial come only from `config/pricing.ts` (single source of truth, also for billing). Never type a price or credit number into a component or into `config/landing.ts`.
- Every marketing page exports `metadata` (or `generateMetadata`) built with `pageMetadata()` from `src/lib/seo.ts`, and new page types are added to `src/app/sitemap.ts`. Use-case pages come from `config/site.ts` (`useCasePages`) + `config/use-cases.ts`; blog posts from `config/blog.ts` + `src/content/blog/*.mdx`. Never put fake ratings or reviews in JSON-LD.
- With Cache Components, anything that reads `headers()`, `cookies()` or `searchParams` must sit inside `<Suspense>` (see `VisitorCurrency`). In dynamic pages (`[slug]`), don't `await params` at the top of the page: pass `params` to a child inside `<Suspense>` with a matching skeleton (see `UseCaseContent`), otherwise the instant-navigation check fails.
- Animations must respect `prefers-reduced-motion`. Don't add/remove elements based on `useReducedMotion()` during render (hydration error); hide them with `motion-reduce:hidden` instead.

---

## 9. Working rules for Claude Code (important — the owner is a beginner)

- Before big changes, show a short plan.
- After every task, end with:
  1. What you changed, in simple words
  2. Files created / changed
  3. Any commands I must run
  4. Any new env variables to add to `.env.local`
  5. Step-by-step "How to test" in the browser
- Keep `.env.example` updated with every variable (no real values).
- Read env variables only through `publicEnv` / `serverEnv` from `src/lib/env.ts`, never `process.env` directly. A new variable must be added to `.env.example` (with a where-to-find-it comment), the zod schema in `src/lib/env.ts`, and the table in `DOCUMENTATION.md`.
- Files that use secrets start with `import "server-only";`.
- Do not add new paid services without asking me first.
- Prefer simple, readable code with short comments. Use TypeScript strictly. No unused code.
- If a fal / Prodia endpoint, price or SDK method is uncertain, check the official docs first and tell me what you found.
- This project uses Next.js 16, which differs from older Next.js. Follow the Next.js rules in @AGENTS.md (read the docs in `node_modules/next/dist/docs/` before writing Next.js code).
- Run `npm run format`, `npm run lint`, `npm run typecheck` and `npm run build` before saying a task is done.
- **Keep `DOCUMENTATION.md` up to date after every prompt:** add a new entry to its "Change log" (newest at the top) with the date, the request, what was done and the files touched, and update its other sections (setup, env variables, features, how to test) whenever they change.
