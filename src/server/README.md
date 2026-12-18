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
  webhook URL; refund at once if the provider refuses), `handleFalWebhook`, `syncJob`,
  `syncStuckJobs` (cron). Jobs end only through the Postgres function `finish_job` (exactly once).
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
  `getAdPresenter`, `getAdVoice`). The user's own client, so Row Level Security applies.
- `orchestrator.ts` — `startAdGeneration(order)`: turns a finished draft into ads (draft → active
  exactly once; one `ad_variants` row per chosen hook, status "queued", the first is the main ad,
  watermarked on trial). Prompt 28 adds credit reservation and the AI jobs. `OrchestratorError`.
- `tts.ts` — text to speech: `synthesize(text, voice, { storageKey, speed })` → MP3 in R2 +
  duration (+ word timestamps when a model gives them; MiniMax doesn't). Waits for fal, so only
  for server code that may wait. Relative `.ts` imports: `scripts/seed-voices.ts` runs it. Tests:
  `tts.test.ts`.
- `scripts.ts` — the ad script writer: `generateScripts(request)` → 5 hooks (in the chosen hook
  styles) + one shared body + CTA, in English, Hindi (Devanagari) or Hinglish (Roman), sized to the
  ad length; `regenerateHook(request, slot)` → one new hook. Every result goes through
  `moderateText()` and is rewritten once if flagged. Tests: `scripts.test.ts`.
- `moderation.ts` — content check before a job starts. A stub that allows everything for now.
