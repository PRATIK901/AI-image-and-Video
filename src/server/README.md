# src/server

Server-only code: Supabase admin client, credit ledger calls (Postgres functions), job
creation, R2 uploads, moderation, rate limits (Upstash), email (Resend), and the
provider-agnostic billing layer.

Never import anything from here into a client component (`"use client"`).

- `account.ts` — current user (`getCurrentUser`), profile, `requireOnboardedUser()` for
  signed-in pages, `afterSignInPath()`.
- `dashboard.ts` — data for the app: `getAppContext()` (user, current workspace, all workspaces,
  credits), checklist, recent ads, 14-day credit usage, products, brand kits, presenters, voices,
  create-ad drafts (`listDrafts`), ad projects (`getAdProject`, `listProjectVariants`), credit
  history, subscription. Uses the user's own client, so Row Level Security applies.
- `credits.ts` — the ONLY way to change credits: `reserveCredits`, `commitCredits`,
  `refundCredits`, `grantCredits`, plus `getBalance`, `hasTrialOnly`, `estimateCredits`,
  `getCreditPrices` (per-tier prices for tier cards) and `CreditError`. Wraps the Postgres credit functions (service role). Tests: `credits.test.ts`.
- `models.ts` — the AI model catalog: `getEnabledModels(type)`, `getTierPresets()`,
  `getTierPreset(tier)` (presenter / voice / B-roll models of a tier). Never returns our costs.
- `jobs.ts` — the job system: `createJob()` (moderation → reserve credits → submit with a signed
  webhook URL; refund at once if the provider refuses) = `prepareJob()` (row + credits held,
  `waiting`) + `submitJob(jobId, inputPatch)` (sent exactly once); `failJob()`, `handleFalWebhook`,
  `syncJob`, `syncStuckJobs` (cron; skips waiting jobs). Jobs end only through the Postgres function `finish_job` (exactly once).
  Tests: `jobs.test.ts`.
- `llm.ts` — text helpers on OpenRouter (model: `OPENROUTER_MODEL`): `enhancePrompt(text, kind)`
  (idea → detailed image / B-roll prompt) and `moderateText(text)` → `{ allowed, reasons }`
  (adult, hate, violence, real people, medical / income claims, fake testimonials). JSON checked
  with zod, retried on temporary errors. Also `summariseProduct(product)` → benefits (max 5),
  target customer, pain points (used by product import). Tests: `llm.test.ts`.
- `safe-fetch.ts` — `safeFetch(url)`: the ONLY way to fetch an address a user gave us (or found on
  a page they gave us). http(s) only, never this machine or a private network (checked on the
  address actually connected to), 5 s / 3 MB / 3 redirects by default. Tests: `safe-fetch.test.ts`.
- `product-import.ts` — `readProductPage(url)` (page + Shopify JSON, details extracted) and
  `copyImagesToR2(workspaceId, urls)` (photos downloaded safely, checked, saved in R2). Used by
  `importProduct` in `src/app/(dashboard)/app/products/actions.ts`. Tests: `product-import.test.ts`.
- `drafts.ts` — create-ad drafts (ad_projects with status "draft"): `insertDraft`, `updateDraft`,
  `deleteDraftRow` (drafts only), and the lookups Generate needs (`getProductName`,
  `countProductPhotos`, `getAdPresenter`, `getAdVoice`). The user's own client, so Row Level Security applies.
- `orchestrator.ts` — turns an ad project into finished ads. `startAdGeneration(order)` (draft →
  active exactly once; one `ad_variants` row per chosen hook; every step's job prepared with its
  share of the credits, then voice-overs + B-roll sent), `advanceAd(projectId)` (sends presenter
  clips whose voice is ready, cancels ones whose voice failed, marks ads "Needs retry", creates
  one render task per format; idempotent), `advanceAfterJob` (fal webhook), `advanceActiveAds`
  (cron), `retryVariant` (Retry button: only the failed parts again), `addHookVariations`
  (Make more variations: new hook ads on a finished ad, only their own hook steps, the
  extra-hook price each). `OrchestratorError`. Tests: `orchestrator.test.ts`.
- `variations.ts` — "Make more variations" on `/app/ads/<id>`: `writeVariationHook()` (a new
  hook for the ad's body, via `regenerateHook`) and `orderHookVariations()` (checks text rules,
  repeats, limits and credits, then `addHookVariations`). `VariationError`. Tests:
  `variations.test.ts`.
- `ad-library.ts` — `listLibraryAds(workspaceId, filters, now)`: the `/app/ads` cards (filters,
  search over ad names + hooks, sort, "more"). Tests: `ad-library.test.ts`.
- `ads.ts` — a started ad as a whole: `shareAd` / `stopSharingAd` (public link `/v/<id>`),
  `renameAd`, `duplicateAd` (new draft, wizard step 1), `deleteAd` (rows, then the ad's R2
  folders; refused while anything is being made). `AdActionError`. Tests: `ads.test.ts`.
- `ad-files.ts` — `loadAdFiles(projectId)`: an ad's finished videos with pack names, read as the
  user (RLS). Used by the A/B pack and single downloads.
- `shared-ads.ts` — `getSharedAd(shareId)`: the public share page's data (service role; only
  finished videos and the product's name). Tests: `shared-ads.test.ts`.
- `images.ts` — the image studio: `orderImageSet()` (4 images over 1–4 scenes), `runImageTool()`
  (background remove / upscale), `animateImage()` (product video), `brollSource()` +
  `copyToProductPhotos()` (Use as B-roll), `saveCreative()`, `deleteStudioImage()`,
  `getStudioPrices()`. `ImageError`. Tests: `images.test.ts`.
- `translations.ts` — "Translate this ad": `translateAdScript()` (the text model translates a
  version's script naturally, moderated, rewritten once if flagged) and `orderTranslation()`
  (checks the edited text, rules and credits, then `addTranslation()` in the orchestrator).
  `TranslationError`. Tests: `translations.test.ts`.
- `script-request.ts` — `buildScriptRequest(workspaceId, settings)`: the script writer's request
  (product + brand kit loaded for the user's own workspace) and `writerProblem()` (words for a
  writer failure). Used by the create-ad wizard and Make more variations.
- `captions.ts` — `editAdCaptions(workspaceId, variantId, lines)`: edited caption lines of a ready
  ad → text check (`moderateText`) → `rerender_ad_captions()` (saves them and puts the ad's render
  tasks back in the worker's queue: no AI, no credits, limited per ad). `editedCues()` keeps each
  line's timing. Tests: `captions.test.ts`.
- `renders.ts` — `handleRenderCallback(taskId)` (from `/api/worker/callback`): after the render
  worker finished a task, saves the ad's poster (`thumbnail_key`), length and AI label. Reads the
  task from the database; idempotent. `checkRenderPoster(taskId, key)` (from
  `/api/worker/safety-check`): the output check of a running task's own poster frame. Tests:
  `renders.test.ts`.
- `broll-prompts.ts` — `writeBrollPrompts(product, script, count)`: one text-model call for the
  B-roll clip prompts; falls back to the ready-made prompts in `config/generation.ts`.
- `tts.ts` — text to speech: `speechInput()` (what MiniMax is sent; also used by the ad's voice
  jobs), `synthesize(text, voice, { storageKey, speed })` → MP3 in R2 +
  duration (+ word timestamps when a model gives them; MiniMax doesn't). Waits for fal, so only
  for server code that may wait. Relative `.ts` imports: `scripts/seed-voices.ts` runs it. Tests:
  `tts.test.ts`.
- `scripts.ts` — the ad script writer: `generateScripts(request)` → 5 hooks (in the chosen hook
  styles) + one shared body + CTA, in English, Hindi (Devanagari) or Hinglish (Roman), sized to the
  ad length; `regenerateHook(request, slot)` → one new hook. Every result goes through
  `moderateText()` and is rewritten once if flagged. Tests: `scripts.test.ts`.
- `moderation.ts` — `checkText(text, context, what)`: the text check (`moderateText`) with a
  polite message (`blockedMessage`) and an `audit_log` row per block; `checkModeration()` (in
  `createJob`): every image / video job prompt is checked. Tests: `moderation.test.ts`.
- `output-safety.ts` — the output safety check on fal (NSFW checker; a video's middle frame):
  `checkJobOutputs()` (jobs.ts, before a studio result is shown), `checkImageUrls()` (a render's
  poster). Blocks are logged. Tests: `output-safety.test.ts`.
- `reports.ts` — "Report this ad": `fileShareReport()` → `file_ad_report()` (limits, hashed IP)
  - an email to `ADMIN_EMAIL`. Tests: `reports.test.ts`.
- `rate-limit.ts` — Upstash rate limits per user (by plan) and per IP: `slowDownFor(action)` in
  server actions, `slowDown(action, who)` in routes, `signInSlowDown(email)`, `limitTier()`.
  Numbers: `config/limits.ts`. Tests: `rate-limit.test.ts`.
- `visitor.ts` — `requestIp()` (the visitor's IP) and `keyedHash(purpose, value)` (HMAC, so IPs and
  emails are stored only as hashes: reports, free trials).
- `worker-auth.ts` — `isWorkerRequest()`: the render worker's `Bearer WORKER_SECRET` check.
- `email-queue.ts` — queue-safe email: `queueEmail()` (outbox row with a unique key, sent after the
  response, never throws), `deliverEmail()`, `drainEmails()` (crons: waiting + retries),
  `renderEmail()`. Tests: `email-queue.test.ts`.
- `notifications.ts` — when each email goes out and to whom (welcome, ad ready / failed, low credits,
  plan activated, monthly summary). Tests: `notifications.test.ts`.
- `email-unsubscribe.ts` — signed one-click unsubscribe links (`unsubscribeLinks`,
  `readUnsubscribeToken`, `unsubscribe`). Tests: `email-unsubscribe.test.ts`.
- `cron-auth.ts` — `isCronRequest()`: the cron routes' `Bearer CRON_SECRET` check.
- `billing/` — billing without a chosen payment company: `types.ts` (`PaymentProvider`,
  `BillingItem`, `CheckoutResult`), `records.ts` (the Postgres billing functions: plan / top-up
  payments, cancel, daily maintenance; `BillingError`), `manual.ts` (the provider in use: "contact
  us" checkout; the admin's `activatePlan`, `addTopUp`, `grantBonus`), `index.ts`
  (`getPaymentProvider()`). Tests: `manual.test.ts`; SQL: `supabase/tests/billing.test.sql`.
- `search.ts` — `searchWorkspace()`: ads, drafts and products for the command palette (user's own client, RLS).
- `admin.ts` — `requireAdmin()` / `isAdminEmail()` / `adminEmails()`: admins are the emails in
  `ADMIN_EMAILS` (else `ADMIN_EMAIL`; 404 for everyone else); `AdminError`, `AdminResult`,
  `adminProblem()`. Tests: `admin.test.ts`.
- `admin-overview.ts` — `/admin` numbers (`getAdminOverview`: daily rows, totals, per model).
- `admin-users.ts` — people and workspaces: `searchPeople`, `getPerson`, `getWorkspaceDetail`,
  `suspendUser` / `unsuspendUser` (Supabase ban + `profiles.suspended_at`).
- `admin-jobs.ts` — `listJobs` (failed / stuck / …), `getJob`, `recheckJob`, `stopJob`,
  `retryJob`, `refundJob` (`admin_refund_job()`).
- `admin-models.ts` — `listAdminModels`, `listTierPresets`, `updateModel`, `updateTierPreset`,
  `publishedCredits` (the price the pricing pages show).
- `admin-reports.ts` — `listReports`, `updateReport`, `stopSharingReportedAd`.
- `admin-audit.ts` — `logAdminAction()` (every admin action) and `listAuditLog()`.
  Tests for these: `admin-panel.test.ts`; SQL: `supabase/tests/admin.test.sql`.
- `account.ts` — who is signed in; `requireOnboardedUser()` (sign in → onboarding → not
  suspended). Tests: `account.test.ts`.
- `admin-billing.ts` — `/admin/billing` data with the admin client: `searchWorkspaces()`,
  `getWorkspaceBilling()`. Call only after `requireAdmin()`.
