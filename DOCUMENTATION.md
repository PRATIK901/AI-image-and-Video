# YourBrand — Project Documentation

A living guide to this project, written for a beginner. It is updated after every prompt.

- **What the product is and the rules we follow:** see [CLAUDE.md](CLAUDE.md) (the permanent brief).
- **This file:** what has actually been built so far, how to run it, and a log of every change.

---

## 1. Current status

| Area                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Status                                                                                                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project brief (`CLAUDE.md`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Done                                                                                                                                                                                   |
| Next.js web app                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Skeleton done (placeholder home page, folders made)                                                                                                                                    |
| Design system (colours, fonts, components)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Done — review at `/design`                                                                                                                                                             |
| Git                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Initialised, commits on `main`                                                                                                                                                         |
| Configuration (env variables, client stubs)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Done — keys still to be filled in `.env.local`                                                                                                                                         |
| Marketing layout (navbar, mobile menu, footer)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Done — pages behind most links not built yet (404)                                                                                                                                     |
| Landing hero (headline, link form, video wall)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Done — uses placeholder sample videos                                                                                                                                                  |
| How it works (4 steps) + interactive demo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Done — front-end animation only, sample video                                                                                                                                          |
| Landing sections: features, use cases, languages, comparison, final CTA                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Done — placeholder videos; verify claims before launch                                                                                                                                 |
| Showcase gallery (`/showcase` + home section)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Done — 12 placeholder ads with stand-in sound                                                                                                                                          |
| Pricing (`/pricing` + home section, INR/USD by country, calculator, FAQ)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Done — FAQ policies marked DRAFT; payments not connected                                                                                                                               |
| About, Contact (form checks only) and 6 legal pages                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Done — legal text is a TEMPLATE: fill in `config/company.ts`, lawyer review needed                                                                                                     |
| SEO: metadata, share images, sitemap, robots, JSON-LD; 7 use-case pages; MDX blog (2 posts)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | Done — set `NEXT_PUBLIC_APP_URL` to the real domain before launch                                                                                                                      |
| Supabase database: 20 tables, RLS, credit ledger + balance view (`supabase/migrations`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Done — pushed to the project ("AI image and video generation"), types generated                                                                                                        |
| Sign-in (Google + email code), protected pages (`src/proxy.ts`), 3-step onboarding, `/app`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Done, tested on the real project — do the dashboard steps in "Sign-in setup"                                                                                                           |
| App shell (`/app`): sidebar, phone tab bar, top bar with live credits, home, 9 section pages                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Done — sections show real data or empty states; ad studio, editors and payments come later                                                                                             |
| Credit system: Postgres functions (balance, reserve, commit, refund, grant, trial) + `src/server/credits.ts`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Done — 45 SQL checks + 26 unit tests; used by the ad orchestrator (credits held per step)                                                                                              |
| AI model catalog (14 models) + ad tier presets (`scripts/seed-models.ts`, `src/server/models.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Done — seeded; Standard/HD B-roll = Kling 3.0 Standard (Seedance was too expensive)                                                                                                    |
| AI provider layer: fal, Prodia, OpenRouter (`src/lib/providers`, `npm run providers:test`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Done — unit-tested; live test waits for your API keys                                                                                                                                  |
| Text helpers: prompt enhancer + text moderation via OpenRouter (`src/server/llm.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Done — 13 unit tests; moderation checks scripts on Generate, the text model writes B-roll prompts                                                                                      |
| Product import (`/app/products`): paste a link (Shopify, WooCommerce, Amazon, Flipkart) or add by hand; safe page reader; AI benefits; photos to R2; editable product card                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Done — 13 SQL checks + 95 unit tests; you still need to check it in the browser (see How to test)                                                                                      |
| Voices: 15 MiniMax voices (English US + Indian, Hindi, Hinglish; women + men) with samples (`npm run voices:seed`), `synthesize()` text-to-speech (`src/server/tts.ts`), voice picker with speed (wizard step 4)                                                                                                                                                                                                                                                                                                                                                                                                                              | Done — 10 SQL checks + 13 unit tests; samples not made yet (needs `FAL_KEY` + R2, ~$0.15)                                                                                              |
| AI presenter library: 40 invented presenters (`npm run presenters:generate`, Seedream 4.5 portraits + optional LTX idle clips on fal), `/app/presenters` filters, hover previews, favourites                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Done — 18 SQL checks + 19 unit tests; presenters not generated yet (needs `FAL_KEY` + R2, ~$1.60 / ~$4.83 with clips)                                                                  |
| Script engine (`src/server/scripts.ts`): 8 hook styles, 5 hooks + body + CTA in English / Hindi / Hinglish, speaking-time check, moderation with one rewrite, script editor (tick 1–5 hooks)                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Done — 22 unit tests; needs `OPENROUTER_API_KEY` to write scripts (see How to test)                                                                                                    |
| Create-ad wizard (`/app/create`): 7 steps (product, script, presenter, voice & language, style, formats, review), drafts saved automatically, live price, Generate → `/app/ads/<id>` live status page                                                                                                                                                                                                                                                                                                                                                                                                                                         | Done — 9 SQL checks + 23 unit tests                                                                                                                                                    |
| Brand kit editor (`/app/brand-kit`): 2 logos, colours + logo palette, caption font, CTA, end card, links, tone, live phone preview, multiple kits                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Done — 14 SQL checks + 35 unit tests; you still need to check it in the browser (see How to test)                                                                                      |
| Ad orchestrator (`src/server/orchestrator.ts`): voice-overs, presenter clips, 2 B-roll clips (LLM prompts) per ad, body made once for all hook variations, credits held per step, "Needs retry" + Retry, render tasks for the worker; live step timeline with time estimate on `/app/ads/<id>`                                                                                                                                                                                                                                                                                                                                                | Done — 12 SQL checks + 26 unit tests; real runs need `FAL_KEY`, R2 and `OPENROUTER_API_KEY`; ⚠ Standard's presenter model (flashtalk) is no longer supported by fal (see Good to know) |
| File storage (Cloudflare R2) + browser uploads (`src/lib/r2.ts`, `/api/uploads`, `<Uploader>`, logo on Brand kit)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Done — tested; real uploads wait for your R2 bucket                                                                                                                                    |
| Job system: createJob, fal/Prodia webhooks, 5-min cron safety net, live job status (`src/server/jobs.ts`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Done — tested live; real AI jobs wait for API keys + R2                                                                                                                                |
| Render worker (`/worker`, Node.js + FFmpeg, Railway): claims render tasks safely, heartbeat, hook + body with B-roll cutaways (full / picture-in-picture), ducked music, corner logo, captions, end card, trial watermark, AI metadata; 9:16 / 4:5 / 1:1 MP4 + poster to R2; 2 retries; callback to the app                                                                                                                                                                                                                                                                                                                                   | Done — 24 SQL checks + 19 worker tests + 5 app tests; sample renders checked on this PC (English + Hindi); not deployed (Railway steps in `worker/README.md`)                          |
| Captions: word timings from speech-to-text (fal Scribe v2, optional "words" step), 5 styles drawn by the worker (bold pop, minimal, karaoke, boxed, emoji), bundled fonts incl. Noto Sans Devanagari, Reels safe zones, "Edit captions" on a ready ad (re-renders only the video, free, 5× per ad)                                                                                                                                                                                                                                                                                                                                            | Done — 12 SQL checks + 24 new worker tests + 11 new app tests; all 5 styles + Hindi rendered and checked on this PC; a real transcript needs `FAL_KEY`                                 |
| "Make more variations" on a finished ad (saved or newly written hooks, the extra-hook price each, body / B-roll reused) and "Download A/B pack" (ZIP of every finished video in every format + a CSV of hooks for Meta Ads Manager)                                                                                                                                                                                                                                                                                                                                                                                                           | Done — 18 new app tests (orchestrator, checks, actions, names / CSV, ZIP, download route); not clicked through in a browser yet (needs a finished ad, so `FAL_KEY` + R2 + the worker)  |
| Ad library (`/app/ads`: one card per ad, poster that plays on hover, Rendering / Ready / Needs retry badges, product / language / tier / date filters, search, sort, live while rendering) + ad page (big player with 9:16 / 4:5 / 1:1, versions, downloads, Copy share link, Rename, Duplicate, Delete with R2 files) + public `/v/<id>` page                                                                                                                                                                                                                                                                                                | Done — 6 SQL checks + 24 new app tests; build checked; not clicked through in a browser yet (needs finished ads, so the API keys + worker)                                             |
| "Translate this ad" on a finished version (`/app/ads/<id>`): Hindi / Hinglish / English (Tamil, Telugu, Bengali, Marathi "coming soon"), natural translation by the text model, editable, new voice-over, presenter re-voiced with Kling LipSync piece by piece, re-assembled with new captions; 50 credits; a new version linked to the original                                                                                                                                                                                                                                                                                             | Done — 12 SQL checks + 29 new app tests + 5 worker tests; cut / join checked with real FFmpeg; not run end to end yet (needs `FAL_KEY`, R2, `OPENROUTER_API_KEY` and the worker)       |
| Image studio (`/app/images`): product image sets (7 scene presets, 4 images, Seedream 4.5 with the product photo as reference, 40 credits), gallery (live, filters, download with an AI note inside the file, delete), background remove (Bria RMBG 2.0, 5 credits), upscale 2× (SeedVR2, 5 credits), "Animate this image" (product video 5 / 10 s with Kling 3.0 Standard, 75 credits per 5 s; or "Use as B-roll" = copy into the product's photos, free), ad creative maker (`/app/images/<id>`: canvas editor, headline / offer / badge / button / logo in brand colours, PNG 1:1 / 4:5 / 9:16, save to gallery)                           | Done — 17 SQL checks + 23 new app tests; not run end to end yet (needs `FAL_KEY`, R2, `OPENROUTER_API_KEY`)                                                                            |
| Ad templates (`/app/templates` + the `/app` home): 17 ready-made ad recipes (7 festivals, 5 sales & offers, 4 content styles, 1 agency pitch) with category filters, muted preview videos and "Trending now" for festivals coming up; "Use template" fills the create-ad wizard (hook styles, tone, music, caption style, end-card text, offer / festival); the ad's B-roll uses the template's camera directions                                                                                                                                                                                                                             | Done — 9 new app tests + 1 worker test; previews are the placeholder sample videos until real template videos exist                                                                    |
| Abuse protection: Upstash rate limits per user and per IP on Generate (all credit orders), scripts, product import and uploads (higher limits on paid plans), sign-in codes limited per IP and per email; disposable emails refused at sign-up; one free trial per email / Google account and at most 3 per IP a day (`trial_claims`, hashes only); Cloudflare Turnstile on email sign-in (checked by Supabase); friendly "slow down" messages                                                                                                                                                                                                | Done — 15 SQL checks + 26 new app tests; needs the Upstash keys on Vercel, and the Turnstile site key + Supabase CAPTCHA setting together                                              |
| Safety: text checks (product import / save, script offer & festival, hooks, image notes, creatives, captions, translations, Generate, every image / video job prompt) with polite reasons; output safety check (NSFW checker on fal) on studio images, a frame of studio videos and each finished ad's poster frame before they are shown; AI note inside every download (PNG / JPEG / MP4) + visible "AI-generated" label switch in the wizard (on by default for India); "Report this ad" on share pages (reports table + email to the admin); every block logged in `audit_log`; custom presenters "Coming soon with consent verification" | Done — 15 SQL checks + 37 new app tests + 4 worker tests; MP4 tagging checked with real FFmpeg; the fal check and the email need `FAL_KEY`, `RESEND_API_KEY`, `ADMIN_EMAIL`            |
| Billing (provider-agnostic, "manual" for now): `PaymentProvider` interface + a manual provider (the admin records UPI payments at `/admin/billing`: activate / renew a plan, top-up packs, bonus credits, cancel); plan renewals add the plan's credits; credits expire by rule (plan credits roll over 1 month, top-ups 12 months, trial 14 days) with a daily cron; top-up packs 500 / 1,500 / 4,000 in INR and USD; `/app/billing` (plan, balance, next expiry, filtered credit history, invoices list, "Payments coming soon" contact box); low-credit banner under 200                                                                   | Done — 43 SQL checks + 39 new app tests; real online payments wait for the payment company                                                                                             |
| Emails (Resend + React Email): dark branded templates — welcome (with the free ads), ad ready (poster + link), ad needs a retry (credits refunded), low credits, plan activated, monthly usage summary; queue-safe outbox (never breaks the main flow, sent after the response, retried by cron, each email once); email preferences in `/app/settings` + one-click unsubscribe; admin preview `/admin/emails`                                                                                                                                                                                                                                | Done — 26 SQL checks + 44 new app tests; real sending needs `RESEND_API_KEY` (+ a verified domain in `EMAIL_FROM`)                                                                     |
| Admin panel `/admin` (only `ADMIN_EMAILS`): overview (signups, active workspaces, ads made today / 7 / 30 days, revenue, provider cost in ₹, gross margin, failure rate per model, daily charts); users & workspaces (search, credit history, credits ± with a note, plan by hand, suspend); jobs (failed / stuck filters, input / output, ask again, stop + refund, retry, refund a finished job); models (on / off, credits, cost, order, badge; tier presets); reports + blocked-content log; audit log of every admin action                                                                                                              | Done — 18 SQL checks + 23 new app tests; checked against the real database                                                                                                             |
| Polish: page transitions, hover effects, skeletons shaped like each page, instant rename / delete with undo on failure, a toast for every action, confetti for the first ad, counting credit numbers, command palette (Ctrl / Cmd + K), keyboard shortcuts in the wizard, shared titles and spacing, reduced motion everywhere                                                                                                                                                                                                                                                                                                                | Done — checked in a real browser (computer and phone size)                                                                                                                             |
| Mobile pass: checked every page at 360, 390 and 768 px; tap targets of at least 44 px, dialogs as bottom sheets on phones, wizard buttons always in reach, one preview video at a time on phones, loading / offline / try-again messages for slow networks                                                                                                                                                                                                                                                                                                                                                                                    | Done — checked in a real browser (computer and phone size)                                                                                                                             |
| Speed and accessibility pass: smaller home-page JavaScript (−14%), no blur filters, CSS hero, lazy posters, next/image everywhere, R2 preconnect, captions on showcase ads, contrast fixes, Accessibility 100 on every public page, own 404 page                                                                                                                                                                                                                                                                                                                                                                                              | Done — measured with Lighthouse (see "Speed and accessibility")                                                                                                                        |
| Error tracking + analytics: Sentry (web + worker, source maps, secrets and personal data removed before sending), PostHog (page views + 12 product events sent by the server, only with consent), cookie banner ("Accept analytics" / "Only necessary", "Cookie settings" in the footer and Settings), funnel guide                                                                                                                                                                                                                                                                                                                           | Done — turns on when the Sentry / PostHog keys are set (see "Error tracking and analytics")                                                                                            |
| Automated tests: unit tests (Vitest), end-to-end tests in a real browser with every provider faked (Playwright), GitHub Actions on every push                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Done — see "Automated tests"                                                                                                                                                           |
| Security review: database rules tested across teams, security headers (CSP, HSTS, no framing), rate limits on every text check, dependency audit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | Done — see "Security"                                                                                                                                                                  |
| Deployment (Vercel + Railway): production guide, worker health check + 5-minute job check, production settings check (`npm run prod:env-check`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Ready — follow "Going live (production) — step by step" (section 4)                                                                                                                    |
| Beta program: in-app feedback (text + screenshot, saved, emailed to the team, `/admin/feedback`), public `/changelog` + "What's new" popup, beta invite codes (`/admin/invites`, `/invite/<code>`, Billing → "Have an invite code?"), referrals (`/app/referrals`, `/r/<code>`: both get 200 bonus credits after the friend's first ad), launch checklist `LAUNCH.md`                                                                                                                                                                                                                                                                         | Done — 37 SQL checks + 10 new app tests; see "Beta program"                                                                                                                            |

---

## 2. Tech versions installed

| Tool                                                    | Version                | Notes                                                                                                                                                                            |
| ------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                                                 | 22.24.0                | On your computer                                                                                                                                                                 |
| Next.js                                                 | 16.5.2                 | App Router, Turbopack, TypeScript. **Cache Components** and **Partial Prefetching** are on (new defaults in Next 16).                                                            |
| React                                                   | 19.3.1                 |                                                                                                                                                                                  |
| Tailwind CSS                                            | 4.3.3                  | v4: no `tailwind.config` file; theme lives in `src/app/globals.css`                                                                                                              |
| shadcn/ui                                               | CLI 4.24.1             | Style `base-nova`, built on **Base UI** (`@base-ui/react`), restyled with our tokens                                                                                             |
| sonner                                                  | 2.0.8                  | Toast notifications (shadcn's recommended toast)                                                                                                                                 |
| Fonts                                                   | Google Fonts           | Space Grotesk (headings) + Inter (body), self-hosted by `next/font`                                                                                                              |
| Motion (formerly Framer Motion)                         | 15.0.3                 | Package `motion`. Same library, new name. Import with `import { motion } from "motion/react"`                                                                                    |
| lucide-react                                            | 1.93                   | Icons                                                                                                                                                                            |
| zod                                                     | 4.6.7                  | Input validation (also checks env variables in `src/lib/env.ts`)                                                                                                                 |
| Vitest (dev dependency)                                 | 5.1.2                  | Unit tests: `npm test`. Config in `vitest.config.mts`; test files sit next to the code (`*.test.ts`)                                                                             |
| @playwright/test (dev dependency)                       | 1.66.1                 | End-to-end tests in a real browser: `npm run test:e2e`. Config in `playwright.config.ts`, tests in `e2e/`                                                                        |
| @types/node (dev dependency)                            | 22                     | Matches Node.js 22 on your computer (Vitest 5 needs it)                                                                                                                          |
| @fal-ai/client                                          | 1.11.0                 | fal.ai's official client (queue API); used only in `src/lib/providers/fal.ts`                                                                                                    |
| @aws-sdk/client-s3, s3-request-presigner, lib-storage   | 3.1192.0               | Talk to Cloudflare R2 (S3 API): upload, signed upload links, streaming copies; only in `src/lib/r2.ts`                                                                           |
| fflate                                                  | 0.8.4                  | Free (MIT) ZIP library: builds the A/B pack ZIP while it downloads; only in `src/lib/zip-stream.ts`                                                                              |
| @next/mdx + @mdx-js/loader + @mdx-js/react + @types/mdx | 16.5 / 3.1 / 3.1 / 2.0 | Blog posts written in MDX (Markdown + React), styled in `src/mdx-components.tsx`                                                                                                 |
| react-email                                             | 6.11.21                | Free (MIT) email templates in React (components + `render`), by Resend; templates in `src/emails`. (`@react-email/components` is deprecated: everything is in `react-email` now) |
| @sentry/nextjs (+ @sentry/node in `/worker`)            | 11.29.0                | Error reports (free Developer plan): browser, server, worker; source maps uploaded at build time. Settings in `src/lib/sentry-options.ts`                                        |
| posthog-js / posthog-node                               | 1.467.12 / 6.13.5      | Analytics (free plan): page views in the browser (only after "Accept analytics"), product events from the server (`track()`)                                                     |
| server-only                                             | latest                 | Marks files that must never be bundled for the browser                                                                                                                           |
| clsx + tailwind-merge                                   | latest                 | Used by `cn()` in `src/lib/utils.ts`                                                                                                                                             |
| Supabase CLI (`supabase`, dev dependency)               | 2.122.1                | Run with `npx supabase …`. Migrations, linking, type generation. v3 exists — not upgraded yet                                                                                    |
| Prettier + prettier-plugin-tailwindcss                  | 3.10.3 / 0.8.1         | Auto-formats code and sorts Tailwind classes                                                                                                                                     |

---

## 3. Folder structure

Each folder has its own `README.md` explaining what goes in it.

```
I am rich/
├── CLAUDE.md                # Permanent project brief (product, stack, rules)
├── DOCUMENTATION.md         # This file: status, setup, env variables, change log
├── LAUNCH.md                # Public launch checklist + the top-10 review (tick before launch)
├── AGENTS.md                # Next.js 16 rules for AI coding agents (managed by Next.js, don't edit)
├── README.md                # Short project intro + how to run
├── components.json          # shadcn/ui settings
├── .prettierrc.json         # Prettier settings
├── .gitignore / .gitattributes
├── .env.example             # Every env variable name + where to get it (no real values, committed)
├── .env.local               # YOUR real keys (never committed, Git ignores it)
├── .github/workflows/ci.yml # GitHub Actions: lint, type-check, unit / worker / database / end-to-end tests on every push
├── playwright.config.ts     # End-to-end test settings (starts the fake services + the built app)
├── e2e/                     # End-to-end tests (Playwright): landing + the whole ad flow, fake providers
│                            #   (fake-services.ts), test seed, helpers, tiny media fixtures; README inside
├── config/
│   ├── site.ts              # Brand, nav + footer links, socials, currency logic
│   ├── landing.ts           # All landing-page words, prices and claims (every section)
│   ├── samples.ts           # Sample ads for the hero video wall, use-case tabs, language switcher
│   ├── showcase.ts          # Showcase gallery items + filter options (typed)
│   ├── pricing.ts           # Plans, prices, credits, credit costs, free trial — single source of truth
│   ├── app.ts               # Signed-in app: sidebar / tab-bar sections, /app home checklist, app links (adHref, createAdHref)
│   ├── ad-style.ts          # Create-ad wizard: steps, 5 caption styles, music moods, formats, hook variations, tier examples
│   ├── generation.ts        # Making an ad: timeline stages, typical seconds per stage (estimates), B-roll fallback prompts
│   ├── commands.ts          # Command palette: search words, quick actions; the wizard's shortcut list
│   ├── templates.ts         # Ad templates: 17 recipes that prefill the wizard (category, season dates, preview, copy, B-roll directions)
│   ├── brand-kit.ts         # Brand-kit choices: caption fonts, CTA presets, end-card styles, tones, defaults
│   ├── products.ts          # Product limits (benefits, photos, imports per hour), form currencies
│   ├── voices.ts            # Voice languages, genders, styles, language boosts, speed range (0.9–1.15), max characters
│   ├── labels.ts            # labelOf(): a tag's label (shared by presenters + voices)
│   ├── presenters.ts        # Presenter tags: genders, age ranges, regions, settings (+ image scene), vibes, languages
│   ├── hooks.ts             # Hook library: 8 hook styles (description, example, rules for the script writer)
│   ├── scripts.ts           # Script languages (en / hi / hinglish, speaking speed), ad lengths, script limits
│   ├── company.ts           # Legal name, address, CIN/GSTIN, grievance officer [placeholders] + About/Contact words
│   ├── legal/               # Text of the 6 legal pages (terms, privacy, refunds, acceptable-use, ai-content-policy, grievance)
│   ├── use-cases.ts         # Content of the 7 SEO landing pages /use-cases/<slug>
│   ├── blog.ts              # Blog post list (title, date, description, tags)
│   └── analytics.ts         # Analytics events + their properties, cookie banner words, consent cookie, kept address params
├── scripts/
│   ├── ui-add.mjs           # npm run ui:add -- <name>: add shadcn component + fix imports
│   ├── check-env.ts         # npm run env:check: lists missing/invalid env variables
│   ├── seed-models.ts       # npm run db:seed-models: AI model catalog + ad tier presets → database
│   ├── generate-presenters.ts # npm run presenters:generate: AI presenter portraits (+ idle clips) → R2 + database
│   ├── presenter-roster.ts  # The 40 invented presenters (name, age, region, setting, look)
│   ├── seed-voices.ts       # npm run voices:seed: voice samples (MiniMax on fal) → R2 + voices table
│   ├── voice-catalog.ts     # The 15 voices (MiniMax voice id, language, gender, accent, style)
│   └── test-providers.ts    # npm run providers:test: one cheap real call to fal, Prodia, OpenRouter
├── supabase/
│   ├── config.toml          # Supabase CLI settings (local database ports, project id)
│   ├── templates/           # sign-in-code.html: the email with the 6-digit code (paste into Supabase)
│   ├── migrations/          # SQL files that build the database: tables, RLS, credit ledger + functions (run in order)
│   └── tests/               # credits / catalog / jobs / brand_kits / products / presenters / voices / ad_drafts / ad_generation / render_worker / captions .test.sql (npm run db:test, always rolled back)
├── vercel.json              # Vercel settings: Mumbai region + 3 daily crons (the worker runs the 5-minute job check)
├── worker/                  # Render worker: separate Node.js + TypeScript + FFmpeg service (Railway), own package.json,
│                            #   Dockerfile, .env.example; src/ (loop, queue, R2, FFmpeg edit, caption styles), assets/
│                            #   (bundled fonts + emoji pictures), scripts/make-emoji.ts, README with run + deploy steps
├── .dockerignore            # What the worker's Docker build may see (worker/, src/lib/, config/ — never .env files)
├── public/                  # Static files served as-is (images, videos)
│   ├── demo/serum.svg       # Product picture used in the fake demo
│   ├── showcase/            # Showcase ads: <id>.mp4 (with sound) + <id>.jpg poster
│   └── samples/             # Placeholder sample ads: sample-01…09 + lang-english/hindi/hinglish (.mp4 + .jpg)
└── src/
    ├── app/
    │   ├── (marketing)/     # Public website: layout.tsx (navbar + footer), page.tsx (home "/"),
    │   │                    #   showcase/page.tsx ("/showcase"), pricing/page.tsx ("/pricing"),
    │   │                    #   about/, contact/, terms/, privacy/, refunds/, acceptable-use/,
    │   │                    #   ai-content-policy/, grievance/, use-cases/ (+ [slug]), blog/ (+ [slug]),
    │   │                    #   email/unsubscribe/ (the "Unsubscribe" link of our emails, noindex),
    │   │                    #   account-suspended/ (where suspended people land, noindex)
    │   ├── (auth)/          # layout.tsx (split: form + video wall), actions.ts (sign-in server actions),
    │   │                    #   login/, signup/, onboarding/ (+ actions.ts), auth/callback/route.ts (Google)
    │   ├── (dashboard)/     # Signed-in app: app/layout.tsx (sidebar + top bar + phone tab bar), app/page.tsx ("/app" home),
    │   │                    #   app/actions.ts (switch workspace), create/ (wizard + actions.ts, draft-actions.ts), ads/ (+ [adId]/ live status + actions.ts: Retry),
    │   │                    #   products/ (+ [productId]/), presenters/, brand-kit/,
    │   │                    #   images/ (image studio + actions.ts; [imageId]/ ad creative maker), templates/, billing/, settings/
    │   ├── admin/           # Admin panel at /admin (ADMIN_EMAILS only): layout.tsx (menu), page.tsx (overview + charts),
    │   │                    #   users/ (people, workspaces, credits, plan, suspend), jobs/ (filters, input / output, fixes),
    │   │                    #   models/ (models + tier presets), reports/ (reports + blocked content), audit/ (audit log),
    │   │                    #   billing/ (record UPI payments, top-ups, bonus credits), emails/ (templates, test send,
    │   │                    #   latest emails); each with actions.ts; admin-actions.test.ts
    │   ├── api/             # Server endpoints: uploads/ (signed upload links), webhooks/fal + webhooks/prodia
    │   │                    #   (job results), webhooks/billing (payment company, 404 while manual),
    │   │                    #   cron/sync-jobs (stuck jobs + waiting emails), cron/billing (daily: plans ended, credits expired),
    │   │                    #   cron/emails (daily: monthly summaries, retries), email/unsubscribe (one-click), worker/callback (render worker done),
    │   │                    #   ads/[adId]/ab-pack (Download A/B pack: ZIP + CSV), ads/[adId]/download (one video),
    │   │                    #   images/[imageId]/download (a gallery file, AI note inside); + tests
    │   ├── v/[shareId]/     # Public view-only page of a shared ad ("Made with" badge, noindex)
    │   ├── design/          # Hidden /design page showing the whole design system
    │   ├── layout.tsx       # Wraps every page (fonts, dark theme, tooltips, toasts, motion, default SEO)
    │   ├── sitemap.ts       # /sitemap.xml        robots.ts → /robots.txt
    │   ├── opengraph-image.tsx, twitter-image.tsx  # Default share image
    │   ├── icon.tsx, apple-icon.tsx                # Browser-tab / home-screen icon (brand mark)
    │   └── globals.css      # Design tokens: colours, fonts, gradient, glass, glow
    ├── emails/              # React Email templates (dark, branded): layout.tsx, parts.tsx, theme.ts (email colours),
    │                        #   welcome, ad-ready, ad-failed, low-credits, plan-activated, monthly-summary;
    │                        #   index.tsx (registry: props schema, category, subject), samples.ts + test
    ├── components/
    │   ├── ui/              # 19 restyled shadcn/ui components (incl. Sheet, Accordion)
    │   ├── motion/          # FadeIn, StaggerChildren, AnimatedGradient, GlowCursor, PageTransition / Reveal, AnimatedNumber, NavigationProgress
    │   ├── marketing/       # Navbar, MobileMenu, Footer, Logo, Hero, HeroForm, VideoWall, LazyVideo,
    │   │                    #   SectionHeading, HowItWorks, DemoCard, FeaturesBento, UseCasesTabs,
    │   │                    #   LanguageSwitcher, ComparisonTable, FinalCta, PhoneFrame,
    │   │                    #   ShowcaseGallery, ShowcasePlayer, ShowcaseSection, TierBadge,
    │   │                    #   PricingSection, PlanCards, PricingCalculator, CreditsTable, FaqAccordion…,
    │   │                    #   ContactForm
    │   ├── seo/             # JsonLd (structured data <script>)
    │   ├── legal/           # LegalPage: shared reading layout for all legal pages
    │   ├── auth/            # AuthForm (Google + email code), OnboardingWizard, page parts, GoogleIcon
    │   ├── brand-kit/       # BrandKitEditor (form), BrandKitPreview (2 phones), BrandKitActions / NewBrandKitButton,
    │   │                    #   caption-fonts.ts (the curated fonts via next/font)
    │   ├── products/        # AddProductDialog (paste link / upload manually), ProductEditor (editable card),
    │   │                    #   ProductDetailsFields, DeleteProductButton
    │   ├── create/          # The create-ad wizard: AdWizard, WizardProgress, 7 step components, DraftList
    │   ├── ads/             # AdStatus (live step timeline of an ad + its hook variations, estimate, Retry)
    │   ├── templates/       # Ad templates: TemplateCard (preview video, Trending now, Use template), TemplateGrid (filters, pause)
    │   ├── images/          # Image studio: ImageSetForm, GalleryCard (tools menu, Animate dialog), GalleryLive,
    │   │                    #   CreativeEditor (canvas ad creative maker)
    │   ├── scripts/         # ScriptEditor (hook cards, body, CTA, timing bar)
    │   ├── presenters/      # PresenterBrowser (filters), PresenterCard (preview clip, ♥, selectable)
    │   ├── voices/          # VoicePicker (filters, samples, speed)
    │   ├── consent/         # ConsentBanner (cookie banner) + CookieSettingsButton, AnalyticsIdentify (links visits to the user)
    │   └── dashboard/       # App shell: AppSidebar, MobileTabBar, AppTopBar, WorkspaceSwitcher, CreditPill (live),
    │                        #   NotificationsMenu, UserMenu; shared EmptyState, PageHeader, skeletons, AdCard,
    │                        #   form-parts (FormSection, FieldError);
    │                        #   home/ (Greeting, OnboardingChecklist, PasteLinkBox, CreditUsageChart, home sections);
    │                        #   Uploader (drag-and-drop image upload with progress + preview)
    ├── lib/
    │   ├── utils.ts         # cn() helper for class names
    │   ├── use-can-hover.ts # Tells mouse devices (hover) from touch devices
    │   ├── use-job-status.ts # useJobStatus(jobId): live job status in the browser (Realtime)
    │   ├── use-ad-progress.ts # useAdProgress(projectId): live ads, step jobs and render tasks of an ad (Realtime)
    │   ├── ad-plan.ts       # An ad's steps, credit split per step, live timeline + time left (+ tests)
    │   ├── generation-inputs.ts # What presenter / B-roll models are sent, job files, the render task shape (+ tests)
    │   ├── ad-draft.ts      # The create-ad draft: shape + defaults, what each step needs, adOrder() for pricing (+ tests)
    │   ├── presenter-recommend.ts # Product category from its words + 3 recommended presenters (+ tests)
    │   ├── visitor-currency.ts # Server only: INR/USD from Vercel's x-vercel-ip-country header
    │   ├── validation/      # zod rules for forms: contact.ts, auth.ts (email, code), onboarding.ts, brand-kit.ts, product.ts, script.ts (+ tests)
    │   ├── palette.ts       # Logo colour extraction + contrast helpers (+ tests)
    │   ├── brand-kit.ts     # endCardLook(), caption highlight, displayWebsite() for preview + renderer (+ tests)
    │   ├── redirects.ts     # Safe ?next= handling, protected paths, /app?url=&plan= links
    │   ├── product-url.ts   # Checks / tidies a pasted product link
    │   ├── product-extract.ts # Product details from page HTML: JSON-LD, OpenGraph, Shopify JSON, Amazon (+ tests)
    │   ├── network-address.ts # Which addresses the server may fetch: public internet only (+ tests)
    │   ├── products.ts      # formatProductPrice()
    │   ├── presenter-generation.ts # Presenter prompts, fal inputs, run plan + cost (pure, + tests)
    │   ├── presenter-filters.ts # Presenter library filters (+ tests)
    │   ├── voice-seeding.ts # Voice sample lines, run plan + cost (pure, + tests)
    │   ├── script-timing.ts # Speaking time of a script, too-long warnings, word targets (+ tests)
    │   ├── credit-estimate.ts # Credit price of an ad order (pure maths; prices come from the models table) + tests
    │   ├── seo.ts           # pageMetadata() + JSON-LD builders (Organization, SoftwareApplication, FAQPage, BlogPosting)
    │   ├── og-image.tsx     # Branded share-image design (next/og)
    │   ├── brand-mark.tsx   # Brand colours + logo tile for generated images
    ├── content/blog/        # Blog posts (.mdx)
    ├── assets/fonts/        # Font files for generated images (Open Font License)
    ├── mdx-components.tsx   # Styles for blog posts (required by @next/mdx)
    │   ├── env.ts           # Checked env variables: publicEnv (anywhere), serverEnv (server only)
    │   ├── supabase/        # client.ts (browser), server.ts (logged-in user), admin.ts (bypasses RLS); types.ts (generated by npm run db:types)
    │   ├── r2.ts            # Cloudflare R2: uploadBuffer, uploadFromUrl, getSignedUploadUrl, getPublicUrl,
    │   │                    #   getObjectInfo, deleteObject (+ test)
    │   ├── uploads.ts       # Upload rules (types, sizes), bucket folders, key helpers, sniffImageType (+ test)
    │   ├── redis.ts         # Upstash Redis client (getRedis; null while not set up)
    │   ├── rate-limit.ts    # "Slow down" texts + the in-memory stand-in limiter (+ test)
    │   ├── email-rules.ts   # Disposable email check, normalizeEmail for trials (+ test)
    │   ├── email.ts         # Resend email (sendEmail: idempotency key, headers, reply-to; emailConfigured)
    │   ├── email-dates.ts   # India-time dates of scheduled emails (last month, day of month) (+ test)
    │   ├── commands.ts      # Command palette: which items fit the typed words (+ test)
    │   ├── video-rules.ts, video-in-view.ts # Which preview videos may play (one on phones, none with data saver; + test)
    │   ├── use-connection.ts # offline / slow / ok, live
    │   ├── use-keyboard-inset.ts # Keeps a bottom sheet above the phone's keyboard
    │   ├── shortcuts.ts     # Create-ad wizard: which key does what (+ test)
    │   ├── optimistic-removals.ts # Hide a deleted item at once, bring it back if it fails (+ test)
    │   ├── confetti.ts      # Confetti burst; first-ad.ts: once per workspace, for the first ad (+ test)
    │   ├── admin-stats.ts   # Overview maths: revenue / cost in ₹, margin, failure rate, today / 7 / 30 days (+ test)
    │   ├── admin-format.ts  # Admin pages: India dates, numbers, page links
    │   ├── billing.ts       # Billing rules without network: periods, expiry dates, creditSchedule, history filters (+ test)
    │   ├── use-live-credits.ts # Live credit balance (Realtime), used by the credit pill and the low-credit banner
    │   ├── scrub.ts         # Removes secrets and personal data from error reports (+ test)
    │   ├── sentry-options.ts # Sentry privacy settings shared by browser, server and worker
    │   ├── monitoring-client.ts # Sentry in the browser (loads when idle, only with a DSN)
    │   ├── analytics-client.ts # PostHog in the browser (loads only after "Accept analytics")
    │   ├── analytics-url.ts # Cleans addresses before PostHog (keeps only campaign tags) (+ test)
    │   ├── consent.ts       # The cookie banner's answer (cookie read / write, events) (+ test)
    │   └── providers/       # AI providers (server-only): types.ts (AIProvider), fal.ts, prodia.ts,
    │                        #   openrouter.ts (generateJson), index.ts (getProvider) + tests
    ├── server/              # Server-only code: account.ts (current user, profile, onboarding check),
    │                        #   dashboard.ts (app data: workspace + credits, checklist, ads, usage, lists),
    │                        #   credits.ts (reserve / commit / refund / grant credits, estimateCredits, getCreditPrices) + tests,
    │                        #   drafts.ts (save / delete create-ad drafts, lookups for Generate),
    │                        #   orchestrator.ts (startAdGeneration, advanceAd, retryVariant: ad project → jobs → render tasks) + tests,
    │                        #   broll-prompts.ts (B-roll prompts from the text model, with fallbacks),
    │                        #   renders.ts (after the render worker: poster, length, AI label, caption lines on the ad) + tests,
    │                        #   captions.ts (editAdCaptions: edited caption lines → re-render, free) + tests,
    │                        #   variations.ts (Make more variations: checks, then addHookVariations) + tests,
    │                        #   ad-library.ts (the /app/ads grid with filters), ads.ts (share / rename / duplicate /
    │                        #   delete), ad-files.ts (an ad's videos with pack names), shared-ads.ts (/v page) + tests,
    │                        #   translations.ts (Translate this ad: translate, check, order) + tests,
    │                        #   images.ts (image studio: sets, background remove, upscale, animate, creatives, delete) + tests,
    │                        #   script-request.ts (the script writer's request for a product, shared),
    │                        #   models.ts (getEnabledModels, getTierPreset(s)) + tests,
    │                        #   jobs.ts (createJob = prepareJob + submitJob, failJob, webhooks, syncJob, syncStuckJobs) + tests,
    │                        #   llm.ts (enhancePrompt, moderateText, summariseProduct via OpenRouter) + tests,
    │                        #   moderation.ts (checkText: text check + audit log; checkModeration: the job gate) + tests,
    │                        #   rate-limit.ts (slowDown / slowDownFor / signInSlowDown: Upstash limits per user + IP) + tests,
    │                        #   visitor.ts (requestIp, keyedHash: IPs and emails as keyed hashes),
    │                        #   billing/ (types.ts PaymentProvider, records.ts database functions, manual.ts UPI by hand,
    │                        #   index.ts getPaymentProvider) + tests, admin.ts (requireAdmin: ADMIN_EMAILS) + test,
    │                        #   admin-billing.ts (/admin/billing data), admin-overview.ts, admin-users.ts (search,
    │                        #   suspend), admin-jobs.ts (list, ask again, stop, retry, refund), admin-models.ts,
    │                        #   admin-reports.ts, admin-audit.ts (logAdminAction, listAuditLog), admin-panel.test.ts,
    │                        #   account.ts (requireOnboardedUser: suspended → /account-suspended) + test,
    │                        #   cron-auth.ts (Bearer CRON_SECRET check),
    │                        #   email-queue.ts (queueEmail / deliverEmail / drainEmails: the outbox), notifications.ts
    │                        #   (when each email goes out), email-unsubscribe.ts (signed one-click links) + tests,
    │                        #   output-safety.ts (NSFW check of finished images / video frames on fal) + tests,
    │                        #   reports.ts ("Report this ad": file_ad_report + email to the admin) + tests,
    │                        #   worker-auth.ts (the render worker's Bearer WORKER_SECRET check),
    │                        #   scripts.ts (generateScripts, regenerateHook: ad scripts, moderated) + tests,
    │                        #   tts.ts (synthesize: text → MP3 in R2 + duration, MiniMax on fal) + tests,
    │                        #   analytics.ts (track: PostHog events from the server, consent + once keys) + tests,
    │                        #   consent.ts (the consent cookie on the server, copy it to the profile),
    │                        #   safe-fetch.ts (fetch user-given links safely: SSRF protection, limits) + tests,
    │                        #   product-import.ts (read a product page, copy its photos to R2) + tests,
    │                        #   moderation.ts (content check before a job — stub for now)
    ├── instrumentation.ts   # Server start: Sentry (sentry.server.config.ts) + errors of every request
    ├── instrumentation-client.ts # Browser start: Sentry and (with consent) PostHog, loaded when idle
    └── proxy.ts             # Runs before /app, /admin, /onboarding, /login, /signup: session + redirects
```

---

## 4. Setup (how to run the project)

**First time (or after pulling new code):**

```bash
npm install
```

**Start the app while developing:**

```bash
npm run dev
```

Then open **http://localhost:3000** in your browser. The page reloads by itself when you save a file. Stop the server with `Ctrl + C` in the terminal.

**Other useful commands:**

| Command                                                                      | What it does                                                                                                                             |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run build`                                                              | Makes a production build (catches errors before deploying)                                                                               |
| `npm run start`                                                              | Runs the production build locally (after `npm run build`)                                                                                |
| `npm run lint`                                                               | Checks code for common mistakes (ESLint)                                                                                                 |
| `npm run typecheck`                                                          | Checks TypeScript types                                                                                                                  |
| `npm run format`                                                             | Auto-formats all files with Prettier                                                                                                     |
| `npm run format:check`                                                       | Checks formatting without changing files                                                                                                 |
| `npm run ui:add -- <name>`                                                   | Adds a shadcn/ui component and fixes its imports                                                                                         |
| `npm run env:check`                                                          | Checks every env variable in `.env.local` and lists problems                                                                             |
| `npm run db:push`                                                            | Applies new database migrations to the linked Supabase project                                                                           |
| `npm run db:types`                                                           | Generates `src/lib/supabase/types.ts` from the linked database                                                                           |
| `npm test`                                                                   | Runs the unit tests (Vitest)                                                                                                             |
| `npm run db:test`                                                            | Runs the SQL tests (supabase/tests, every file) on the linked database (rolls back)                                                      |
| `npm run test:e2e`                                                           | End-to-end tests in a real browser (needs `npm run build` first). Full flow only on GitHub Actions — see "Automated tests"               |
| `npm run test:e2e:seed`                                                      | Fills a LOCAL test database for the end-to-end tests (models + a test presenter / voice); refuses any other database                     |
| `npm run test:e2e:report`                                                    | Opens the last end-to-end test report (screenshots, videos and traces of failures)                                                       |
| `npm run db:seed-models`                                                     | Writes the AI model catalog + tier presets (safe to repeat; stops if `/admin/models` changed something — `-- --overwrite` to undo those) |
| `npm run prod:env-check`                                                     | Checks `.env.production.local` (the live site's settings) with extra production rules                                                    |
| `npm run prod:seed-models` / `prod:voices-seed` / `prod:presenters-generate` | The seed commands for the production database (read only `.env.production.local`)                                                        |
| `npm run providers:test`                                                     | One cheap REAL call to fal, Prodia and OpenRouter (costs < $0.01); add `-- fal` for one                                                  |

### Database setup (Supabase CLI) — step by step

The database is built from the SQL files in `supabase/migrations/` (run oldest first). You run them with the **Supabase CLI**, which is already installed in the project (`npx supabase …`, version 2.x). Run every command in a terminal **in the project folder**.

**Once: create the project and connect the CLI**

1. Go to https://supabase.com → sign in → **New project**. Name it e.g. `yourbrand`, pick a **strong database password** (save it in a password manager, you need it in step 5) and region **South Asia (Mumbai)**. The free plan is fine. Wait ~2 minutes until the project is ready.
2. Copy the three keys into `.env.local` (see the table in section 5: Project URL, Publishable key, Secret key), then run `npm run env:check`.
3. Find your **project ref**: Project Settings → General → **Project ID** (a code like `abcdefghijklmnopqrst`; it's also in the dashboard address `supabase.com/dashboard/project/<ref>`).
4. Log the CLI in to your Supabase account (opens the browser; once per computer):
   ```bash
   npx supabase login
   ```
5. Link this folder to your project (asks for the database password from step 1):
   ```bash
   npx supabase link --project-ref <your-project-ref>
   ```

**Every time there are new migration files**

6. Preview what will run (changes nothing):
   ```bash
   npx supabase db push --dry-run
   ```
7. Apply them (type `Y` to confirm):
   ```bash
   npm run db:push
   ```
   Already-applied files are skipped — Supabase remembers them. Never edit a file that was already pushed; add a new one with `npx supabase migration new <short_name>`.
8. Regenerate the TypeScript types (creates/overwrites `src/lib/supabase/types.ts`), then check:
   ```bash
   npm run db:types
   npm run typecheck
   ```
   Use the npm script, not `npx supabase gen types … > file` typed straight into Windows PowerShell 5 — PowerShell's `>` saves the file as UTF-16 and TypeScript can't read it.
9. Fill the AI model catalog and the ad tier presets (safe to run again any time — it updates rows by name):
   ```bash
   npm run db:seed-models
   ```

**Check it worked:** Supabase dashboard → **Table Editor** shows 20 tables (+ the view `workspace_credit_balance`), each with a "RLS enabled" badge; **Database → Policies** lists the rules; **Advisors → Security Advisor** should show no errors.

**Optional — a local database on your computer** (needs Docker Desktop running): `npx supabase start` (first time downloads a few GB), `npx supabase db reset` (rebuilds the local database from the migrations), `npx supabase gen types --local --lang=typescript --schema public`, `npx supabase stop` when done. The local dashboard is at http://localhost:54323.

### Webhooks on your computer (a tunnel) — step by step

fal only sends webhooks to a public `https://` address, never to `localhost`. A **tunnel** gives your computer a temporary public address. Cloudflare's **Quick Tunnel** is free and needs no account (checked on developers.cloudflare.com on 2026-12-17; it's for testing only, the address changes every time, max 200 requests at once).

1. **Install `cloudflared`** (once): download https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.msi and run it (64-bit Windows). Close and reopen the terminal, then check: `cloudflared --version`.
2. **Start the app:** `npm run dev` (port 3000).
3. **Start the tunnel** in a second terminal: `cloudflared tunnel --url http://localhost:3000`. After a few seconds it prints an address like `https://random-words-here.trycloudflare.com` — keep this terminal open.
4. **Tell the app** to use it for webhooks: in `.env.local` set `WEBHOOK_BASE_URL=https://random-words-here.trycloudflare.com` (your address, no `/` at the end). Stop and restart `npm run dev` (env files are read at start).
5. **Check it reaches you:** in a third terminal, `curl -X POST "https://random-words-here.trycloudflare.com/api/webhooks/fal?job=x&token=x"` → `{"error":"Invalid job token."}` (401). That answer came from your computer through the tunnel.
6. Jobs created now get webhook URLs on the tunnel, and fal's results arrive on your computer. Watch the `npm run dev` terminal for `POST /api/webhooks/fal`.
7. **Run the safety net by hand** (no scheduler on your computer): `curl -H "Authorization: Bearer <your CRON_SECRET>" http://localhost:3000/api/cron/sync-jobs` — Prodia jobs are only finished this way. The daily billing job works the same way: `…/api/cron/billing`.
8. When done: Ctrl+C in the tunnel terminal and empty `WEBHOOK_BASE_URL` again. Every new tunnel has a new address: repeat step 4.

Anyone who knows the tunnel address can reach your local app while it runs — webhook routes still check the token and signature, but don't share the address.

### File storage setup (Cloudflare R2) — step by step

R2 is where every image and video is kept. Its free tier (10 GB stored, millions of reads and writes a month, no download fees) is plenty to start, but Cloudflare asks for a card before you can use R2. Checked on developers.cloudflare.com/r2 on 2026-12-17; button names can change slightly.

1. **Turn on R2:** sign in at https://dash.cloudflare.com (a free account is fine) → left menu **R2 Object Storage**. The first time, follow **Purchase R2 / Add R2 subscription** (free plan; card needed). Cloudflare only lets you make API tokens after this.
2. **Create the bucket:** R2 Object Storage → **Create bucket** → name `yourbrand-media` (lowercase letters, numbers and `-` only) → location **Automatic** → storage class **Standard** → **Create bucket**. Put the name in `.env.local` as `R2_BUCKET=yourbrand-media`.
3. **Public link for files** (so the app can show images and videos):
   - For now: open the bucket → **Settings** → **Public Development URL** → **Enable** → type `allow` → **Allow**. Copy the address shown (`https://pub-….r2.dev`) into `R2_PUBLIC_URL`. Cloudflare limits how fast r2.dev links load: fine for testing, not for real customers.
   - Before launch: bucket → **Settings** → **Custom Domains** → **Add** → e.g. `media.yourdomain.com` (the domain must be on Cloudflare) → **Continue** → **Connect Domain**, wait for **Active**, then set `R2_PUBLIC_URL=https://media.yourdomain.com`.
4. **CORS** (lets the browser upload straight into the bucket): bucket → **Settings** → **CORS Policy** → **Add CORS policy** → **JSON** tab → paste this, putting your real site address in place of the second line → **Save**:
   ```json
   [
     {
       "AllowedOrigins": ["http://localhost:3000", "https://your-domain.com"],
       "AllowedMethods": ["PUT", "GET", "HEAD"],
       "AllowedHeaders": ["Content-Type"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
   No path or trailing `/` in the addresses. Add each extra address you use (e.g. a Vercel preview URL). Changes can take up to 30 seconds.
5. **API token** (the app's password for the bucket): R2 Object Storage overview → **Account Details** → next to **API Tokens** select **Manage** → **Create Account API token** → name `yourbrand-app` → permission **Object Read & Write** → limit it to the bucket `yourbrand-media` → **Create Account API token**. Copy **Access Key ID** into `R2_ACCESS_KEY_ID` and **Secret Access Key** into `R2_SECRET_ACCESS_KEY` — the secret is shown only once. (You don't need the "Token value" shown on the same screen.)
6. **Account ID:** on the same R2 overview page, **Account Details** → **Account ID** → `R2_ACCOUNT_ID`.
7. Run `npm run env:check` (all five `R2_` lines should say "set"), then restart `npm run dev`.
8. Try it: `/app/brand-kit` → upload a logo (see "How to test" → "File uploads").

### Sign-in setup (Supabase Auth: email code + Google) — step by step

Do the "Database setup" above first (onboarding needs the tables). `.env.local` must have the 3 Supabase keys and `NEXT_PUBLIC_APP_URL=http://localhost:3000`.

**A. Email sign-in with a 6-digit code (Supabase dashboard)**

1. **Authentication → URL Configuration**
   - **Site URL:** `http://localhost:3000` (change to `https://<your-domain>` at launch).
   - **Redirect URLs → Add URL:** `http://localhost:3000/auth/callback` (at launch also `https://<your-domain>/auth/callback`).
2. **Authentication → Emails → Templates.** (If this page shows a banner asking for custom SMTP, or your change doesn't stay after saving, do step 4 first: Supabase may only allow template changes with your own email sender.) Open **Magic link**, set the subject to `Your sign-in code`, and replace the body with the contents of `supabase/templates/sign-in-code.html` → **Save**. Do the same for **Confirm signup** (new users get that one). The `{{ .Token }}` in the template becomes the 6-digit code; without it Supabase sends a link instead of a code.
3. **Authentication → Sign In / Providers → Email:** keep it enabled and set **Email OTP length** to `6` → **Save**. **Required:** new Supabase projects send 8-digit codes, and our form takes 6 (`otpLength` in `config/onboarding.ts` — the two must match). Optionally set **Email OTP expiration** to e.g. `600` seconds (10 minutes).
4. **Bot protection (Cloudflare Turnstile, free) — optional while testing, do it before launch.** At https://dash.cloudflare.com → **Turnstile** → **Add widget**: name it, add the hostnames `localhost` and your domain, mode **Managed** → **Create**. Copy the **Site Key** into `.env.local` as `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (and into Vercel). Then in Supabase → **Authentication → Attack Protection** (called "Bot and Abuse Protection" on some screens) → **Enable CAPTCHA protection** → provider **Cloudflare Turnstile** → paste the **Secret Key** → **Save**. Do both at the same time: with only the Supabase part, email sign-in fails ("the check didn't work"); with only the site key, nothing checks the token. To try it locally first, Cloudflare's test keys always pass: site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`.
5. **Before launch — your own email sender.** Supabase's built-in sender only allows a few emails per hour and is meant for testing. Set up **Authentication → Emails → SMTP Settings** with Resend (already in our stack; free plan to start): host `smtp.resend.com`, port `465`, user `resend`, password = a Resend API key, sender e.g. `login@<your-domain>` (the domain must be verified in Resend).

**B. Google sign-in — Google Cloud part**

1. Go to https://console.cloud.google.com → project picker (top left) → **New project** → name it (e.g. your brand) → **Create**, then select it.
2. Menu → **Google Auth Platform** (older screens: _APIs & Services → OAuth consent screen_) → **Get started**:
   - **App information:** app name = your brand name, user support email = your email.
   - **Audience:** **External**.
   - **Contact information:** your email → agree to the policy → **Create**.
3. **Branding** (left menu): add the **App home page** (`https://<your-domain>`), **Privacy policy** (`https://<your-domain>/privacy`) and **Terms of service** (`https://<your-domain>/terms`) links, and under **Authorized domains** add `<project-ref>.supabase.co` (and your own domain once you have one) → **Save**. A logo is optional (adding one requires Google's brand verification).
4. **Data Access → Add or remove scopes:** tick `.../auth/userinfo.email`, `.../auth/userinfo.profile` and `openid` → **Update** → **Save**. These are basic scopes, so no Google security review is needed.
5. **Clients → Create client:**
   - **Application type:** Web application; **Name:** e.g. "Web app".
   - **Authorized JavaScript origins:** `http://localhost:3000` (at launch add `https://<your-domain>`).
   - **Authorized redirect URIs:** `https://<project-ref>.supabase.co/auth/v1/callback` — copy the exact value from Supabase (step C1, "Callback URL (for OAuth)"). Note: this is **Supabase's** address, not ours.
   - **Create**, then copy the **Client ID** and **Client secret** (download the JSON — the secret may not be shown again).
6. **Audience:** while the app is in **Testing**, only the Google accounts listed under **Test users** can sign in — add your own Gmail. Before launch click **Publish app** (status "In production").

**C. Google sign-in — Supabase part**

1. **Authentication → Sign In / Providers → Google** → turn **Enable Sign in with Google** on → paste the **Client ID** and **Client Secret** → **Save**. (The "Callback URL (for OAuth)" shown here is the one for step B5.)
2. That's it — the "Continue with Google" button works now. (Until Google is enabled, the button shows "Google sign-in isn't switched on yet".) Our app never sees the Google secret: it stays in Supabase.

**Tip (OneDrive):** this project lives inside OneDrive, which tries to sync the huge `node_modules` folder. That makes `npm install` slow (it took ~7 minutes). If it becomes annoying, move the project to a folder outside OneDrive (e.g. `C:\dev\yourbrand`) — Git (and later GitHub) will be your backup instead.

### Going live (production) — step by step

The live site gets its **own** Supabase project, R2 bucket, Redis database and secrets, separate from the ones on your computer, so testing never touches real customers' data. Do the steps **in this order** (later steps need addresses from earlier ones). Allow an afternoon. Checked on the providers' sites on 2026-12-24; buttons are sometimes renamed, so look for similar words.

**Plan for now (decided 2026-12-24):** Vercel's **free Hobby plan** and **no own domain yet**. The site runs at `https://<project-name>.vercel.app`, files load from R2's `r2.dev` address, and the render worker on Railway runs the 5-minute job check that Hobby can't. Two limits come with that:

- **Vercel Hobby is for non-commercial use only** (Vercel's fair-use rules). Fine for a private beta with testers; **move to Pro (about $20 a month) before anyone pays you**. Steps: "Later: moving to Vercel Pro" below.
- **Without a domain, emails can't reach other people.** Resend sends only to your own Resend address, and Supabase's built-in sender only to members of your Supabase team. So you can sign in with an email code, but **testers sign in with Google** until you buy a domain ("Later: when you buy a domain").

**What it costs** (check each pricing page; prices change):

| Service                    | Plan for the beta                                                                       | Before real customers                                                         |
| -------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Vercel                     | Hobby, free                                                                             | Pro, about $20 a month                                                        |
| Supabase                   | Free (2 free projects per account; the dev project is the other one)                    | Pro, about $25 a month (daily backups; free projects pause after a week idle) |
| Railway                    | Hobby, $5 a month incl. $5 of usage                                                     | same                                                                          |
| Cloudflare R2              | Free up to 10 GB (card needed)                                                          | same, then about $0.015 per GB a month                                        |
| Upstash, Sentry, PostHog   | Free plans                                                                              | same                                                                          |
| Resend                     | Free plan                                                                               | same (paid when you send a lot)                                               |
| fal.ai, Prodia, OpenRouter | Pay per use (prepaid)                                                                   | same, with spending alerts (step 9)                                           |
| One-time seeding           | about $1.60 (40 presenter photos) or $4.83 with idle clips, + $0.15 for 15 voices (fal) | —                                                                             |

#### Step 0 — A settings file for production (on your computer)

1. In the project folder, copy `.env.example` to a new file named **`.env.production.local`** (VS Code: right-click `.env.example` → Copy, then Paste, then rename). Git ignores it, like `.env.local`.
2. Make **three new secrets** (never reuse the ones from `.env.local`). Run this three times in a terminal and paste one result each into `WEBHOOK_SECRET`, `CRON_SECRET` and `WORKER_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Leave `WEBHOOK_BASE_URL` and `E2E_FAKE_SERVICES_URL` **empty**. Set `ADMIN_EMAILS` to the email(s) you sign in with.
4. You fill in the rest during the next steps. Whenever you want, run `npm run prod:env-check`: it lists what is missing or wrong (e.g. a `localhost` address, or a secret copied from development). The commands that start with `prod:` read **only** this file.

#### Step 1 — Supabase production project

**1a. Create it**

1. https://supabase.com/dashboard → **New project** → organisation: yours → name `yourbrand-prod` → **Generate a password**, but use a password of only letters and digits (easier in step 1b) and save it in a password manager → region **South Asia (Mumbai)** → plan Free (or Pro) → **Create new project**. Wait about 2 minutes.
2. **Project Settings → Data API** → copy the **Project URL** into `NEXT_PUBLIC_SUPABASE_URL`.
3. **Project Settings → API Keys** → copy the **Publishable key** into `NEXT_PUBLIC_SUPABASE_ANON_KEY` and the **Secret key** (click to reveal) into `SUPABASE_SERVICE_ROLE_KEY`.

**1b. Build the database (all migrations)**

We push to production with its connection string, so the CLI's link to your development project (used by `npm run db:test`) stays as it is.

1. In the production project click **Connect** (top of the page) → **Connection String** → type **URI** → method **Session pooler** (works on every internet connection; the "Direct connection" needs IPv6) → copy the string. Replace `[YOUR-PASSWORD]` with the password from 1a.
2. Preview (changes nothing; it should list all migration files):
   ```bash
   npx supabase db push --db-url "postgresql://postgres.<ref>:<password>@aws-0-ap-south-1.pooler.supabase.com:5432/postgres" --dry-run
   ```
3. Run the same command **without** `--dry-run`. It ends with "Finished supabase db push".
4. Check: **Table Editor** shows the tables, each with "RLS enabled"; **Advisors → Security Advisor** shows no errors.
5. Later migrations: run the same two commands again (development first with `npm run db:push`, then production). Don't keep the connection string in any file in the project: it contains the database password.

**1c. AI model catalog**

```bash
npm run prod:seed-models
```

It writes the 19 models and the 3 tier presets (free, nothing is generated). Voices and presenters come in step 7, once R2 and fal are ready.

**1d. Sign-in settings (part 1, the rest in step 5)**

1. **Authentication → Emails → Templates:** **Magic link**: subject `Your sign-in code`, body = the contents of `supabase/templates/sign-in-code.html` → **Save**. Same for **Confirm signup**.
2. **Authentication → Sign In / Providers → Email:** enabled, **Email OTP length** `6` (required: our form takes 6 digits), **Email OTP expiration** `600` → **Save**.
3. Copy `NEXT_PUBLIC_SUPABASE_URL` from `.env.production.local` into the worker's `SUPABASE_URL` later (step 6).

#### Step 2 — Cloudflare R2: production bucket

1. https://dash.cloudflare.com → **R2 Object Storage** → **Create bucket** → name `yourbrand-media-prod` → location **Automatic** → **Standard** → **Create bucket**. → `R2_BUCKET`.
2. Bucket → **Settings** → **Public Development URL** → **Enable** → type `allow` → **Allow**. Copy the `https://pub-….r2.dev` address → `R2_PUBLIC_URL`. (Cloudflare limits how fast r2.dev serves files: fine for a beta. With a domain you switch to `https://files.<your-domain>`; see "Later".)
3. **API token for production:** R2 overview → **Account Details** → **API Tokens: Manage** → **Create Account API token** → name `yourbrand-prod` → **Object Read & Write** → **Apply to specific buckets only** → `yourbrand-media-prod` → **Create**. Copy **Access Key ID** → `R2_ACCESS_KEY_ID`, **Secret Access Key** → `R2_SECRET_ACCESS_KEY` (shown once). **Account ID** (same page) → `R2_ACCOUNT_ID`.
4. CORS comes in step 5 (it needs the Vercel address).

#### Step 3 — The other keys

1. **Upstash (rate limits; required in production):** https://console.upstash.com → **Create Database** → name `yourbrand-prod` → type Regional, region **Mumbai (ap-south-1)** if offered, else the nearest → Free plan → **Create**. In **REST API** copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (not the read-only token).
2. **AI providers:** you may use the same accounts as for development, but make **new keys named `production`**, so one can be switched off without the other:
   - fal: https://fal.ai/dashboard/keys → **Add key** → scope API → `FAL_KEY`.
   - Prodia: https://app.prodia.com/api → **Create token** → `PRODIA_API_KEY`.
   - OpenRouter: https://openrouter.ai/settings/keys → **Create API key** → name `production`, **Credit limit** e.g. `10` → `OPENROUTER_API_KEY`.
3. **Turnstile (bot check on the email form):** dash.cloudflare.com → **Turnstile** → **Add widget** → name `yourbrand-prod` → hostname: your future Vercel address `<project-name>.vercel.app` (step 4 shows it; you can add it then) → mode **Managed** → **Create**. **Site Key** → `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; keep the **Secret Key** for step 5.
4. **Resend:** https://resend.com/api-keys → **Create API Key** → name `production`, permission **Sending access** → `RESEND_API_KEY`. Leave `EMAIL_FROM` empty until you have a domain. `ADMIN_EMAIL` = the email of your Resend account (abuse reports go there).
5. **Sentry (a separate project for production):** sentry.io → **Projects → Create Project** → platform **Next.js** → name `yourbrand-prod` → **Create**. **Settings → Client Keys (DSN)** → `NEXT_PUBLIC_SENTRY_DSN`. For readable errors: **Settings → Auth Tokens → Create New Token** → `SENTRY_AUTH_TOKEN`; your organization slug → `SENTRY_ORG`; `yourbrand-prod` → `SENTRY_PROJECT`. Then turn on **Data Scrubber** and **Prevent Storing of IP Addresses** in the project's **Security & Privacy** settings (as for development).
6. **PostHog (a separate project for production):** posthog.com → project menu (top left) → **New project** → name `YourBrand production` → **Settings → Project → Project API key** → `NEXT_PUBLIC_POSTHOG_KEY`; `NEXT_PUBLIC_POSTHOG_HOST` = `https://us.i.posthog.com` (or `https://eu.i.posthog.com` for an EU project). Keep autocapture, session replay and surveys **off** (see "Error tracking and analytics").
7. `OPENROUTER_MODEL`: leave empty (default) or copy your development value.
8. Run `npm run prod:env-check`. Expected now: only `NEXT_PUBLIC_APP_URL` (step 4) and the warnings about `r2.dev` and `EMAIL_FROM` (fine for the beta).

#### Step 4 — Vercel: the website

1. https://vercel.com → **Sign Up / Log In with GitHub** → plan **Hobby**.
2. **Add New… → Project** → **Import Git Repository** → if asked, **Install** the Vercel app for GitHub on your account (all repositories or just `AI-image-and-Video`) → next to `PRATIK901/AI-image-and-Video` click **Import**.
3. **Configure Project:**
   - **Project Name:** e.g. `yourbrand-app`. Your address will be `https://yourbrand-app.vercel.app` (if the name is taken, Vercel adds letters: check after the deploy).
   - **Framework Preset:** Next.js (found by itself). **Root Directory:** `./`. Build and output settings: leave the defaults.
   - In `.env.production.local` set `NEXT_PUBLIC_APP_URL=https://yourbrand-app.vercel.app` (your name, no `/` at the end).
   - **Environment Variables:** open `.env.production.local`, select everything, copy, and paste it into the first **Key** field: Vercel splits it into one row per variable. Delete the rows with an empty value and the comment-only rows if any appear.
4. **Deploy.** The first build takes about 3–5 minutes. On success you see the site preview → **Continue to Dashboard**.
5. **Check the address:** project → **Settings → Domains**: the `….vercel.app` address listed there must equal `NEXT_PUBLIC_APP_URL`. If not, fix the variable (**Settings → Environment Variables** → `NEXT_PUBLIC_APP_URL` → **Edit**), and in `.env.production.local` too, then **Deployments** → the newest → **⋯ → Redeploy**. (`NEXT_PUBLIC_` values are baked in at build time: every change needs a redeploy.)
6. **Crons:** **Settings → Cron Jobs** lists 3 jobs from `vercel.json`, all once a day (the free plan's limit): sync-jobs 01:00, billing 00:30, emails 03:30 UTC (Vercel may run them any time within that hour). Vercel sends `CRON_SECRET` with each call by itself. The 5-minute job check is done by the worker (step 6).
7. **Only build `main`** (other branches would get preview sites with production keys): **Settings → Git → Ignored Build Step** → **Only build production** → **Save**. If your screen has no such choice, leave it: preview sites are behind Vercel's login by default (**Settings → Deployment Protection**).
8. Leave **Settings → Functions → Region** as it is: `vercel.json` already picks **Mumbai (bom1)**, next to the database.
9. From now on, every push to `main` on GitHub deploys the site by itself (after you commit and push).

#### Step 5 — Connect the pieces that need the Vercel address

**5a. Supabase sign-in (production project)**

1. **Authentication → URL Configuration:** **Site URL** = `https://yourbrand-app.vercel.app`; **Redirect URLs → Add URL** = `https://yourbrand-app.vercel.app/auth/callback` → **Save**.
2. **Attack Protection** (bot protection) → **Enable CAPTCHA protection** → **Cloudflare Turnstile** → paste the Turnstile **Secret Key** (step 3.3) → **Save**. If you haven't added the hostname to the Turnstile widget yet: dash.cloudflare.com → **Turnstile** → your widget → edit its hostnames → add `yourbrand-app.vercel.app` → **Save**.
3. **Google sign-in** (needed for testers until you have a domain):
   - console.cloud.google.com → your project → **Google Auth Platform → Clients** → your web client (or **Create client** → Web application, name "Production").
   - **Authorized JavaScript origins:** add `https://yourbrand-app.vercel.app`.
   - **Authorized redirect URIs:** add the production project's callback, copied from Supabase → **Authentication → Sign In / Providers → Google** → "Callback URL (for OAuth)" (`https://<prod-ref>.supabase.co/auth/v1/callback`) → **Save**.
   - **Branding → Authorized domains:** add `<prod-ref>.supabase.co`. Home page / privacy / terms links: your Vercel address with `/`, `/privacy`, `/terms`.
   - **Audience:** while it says **Testing**, only the Gmail accounts under **Test users** can sign in: add each tester (up to 100). Publish the app ("In production") once you have your domain.
   - Back in Supabase → **Google** → **Enable Sign in with Google** → Client ID + Client Secret → **Save**.

**5b. R2 CORS (browser uploads into the production bucket)**

Bucket `yourbrand-media-prod` → **Settings → CORS Policy → Add CORS policy → JSON** → paste (your address) → **Save**:

```json
[
  {
    "AllowedOrigins": ["https://yourbrand-app.vercel.app"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["Content-Type"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

**5c. Webhook addresses**

Nothing to register anywhere: every fal job carries its own webhook address, built from `NEXT_PUBLIC_APP_URL` (`…/api/webhooks/fal?job=…&token=…`), which is why `WEBHOOK_BASE_URL` must stay empty in production. Prodia has no webhooks (the job check finishes its jobs), and payments are recorded by hand (no payment webhook yet). The worker's callback address comes from its `APP_URL` (step 6). Quick check that the webhook route is reachable:

```bash
curl -X POST "https://yourbrand-app.vercel.app/api/webhooks/fal?job=x&token=x"
```

→ `{"error":"Invalid job token."}` (that refusal is correct: the route is live and checks tokens).

#### Step 6 — Railway: the render worker

1. https://railway.com → **Login with GitHub** → plan **Hobby** (add a card).
2. **New Project → Empty Project** → **+ Create → Empty Service** → rename it `render-worker` (click its name).
3. Service → **Settings → Source → Connect Repo** → `PRATIK901/AI-image-and-Video`, branch `main`. Leave **Root Directory** empty (the Dockerfile uses files from outside `worker/`).
4. Service → **Variables → Raw Editor** → paste (values from `.env.production.local`), then **Update Variables**:
   ```
   RAILWAY_DOCKERFILE_PATH=worker/Dockerfile
   RAILWAY_DEPLOYMENT_DRAINING_SECONDS=30
   SUPABASE_URL=<NEXT_PUBLIC_SUPABASE_URL>
   SUPABASE_SERVICE_ROLE_KEY=<SUPABASE_SERVICE_ROLE_KEY>
   R2_ACCOUNT_ID=<R2_ACCOUNT_ID>
   R2_ACCESS_KEY_ID=<R2_ACCESS_KEY_ID>
   R2_SECRET_ACCESS_KEY=<R2_SECRET_ACCESS_KEY>
   R2_BUCKET=<R2_BUCKET>
   APP_URL=<NEXT_PUBLIC_APP_URL>
   WORKER_SECRET=<WORKER_SECRET>
   CRON_SECRET=<CRON_SECRET>
   SENTRY_DSN=<NEXT_PUBLIC_SENTRY_DSN>
   WORKER_ID=railway-1
   ```
   `CRON_SECRET` makes the worker call `/api/cron/sync-jobs` every 5 minutes (the job check Vercel's free plan can't run). It must be exactly the same value as on Vercel.
5. Service → **Settings**:
   - **Networking:** don't generate a public domain (the worker only calls out).
   - **Deploy → Healthcheck Path:** `/health`. (The worker answers on Railway's `PORT`: 200 while its loop runs, 503 if it is stuck for 2 minutes. Railway checks it at each deploy and afterwards.)
   - **Deploy → Restart Policy:** On Failure. **Replicas:** 1.
   - **Build → Watch Paths:** `/worker/**`, `/src/lib/**`, `/config/**`, `/tsconfig.json` (app-only changes then don't rebuild the worker).
6. Click **Deploy** (top bar; Railway shows the staged changes first). The first build takes a few minutes.
7. **Deployments → View logs** must show `Health check ready port=…`, `Job check timer started every=5min` and `Started poll=5000ms`. If the deploy fails at the health check and there is no `Health check ready` line, add the variable `PORT=8080` and deploy again. If you see `Job check refused (401)`, `CRON_SECRET` differs from Vercel's.
8. **Usage limit:** Railway → your workspace → **Usage** → set a hard limit (e.g. $10), so a mistake can't run up a bill.

#### Step 7 — Voices and presenters (production)

They cost a little on fal, and the scripts show the cost and ask "yes" first.

1. Voices (about $0.15): `npm run prod:voices-seed` → type `yes`. Listen to the samples (Supabase **Table Editor → voices** → `preview_audio_key`; open `<R2_PUBLIC_URL>/<preview_audio_key>` in the browser). Then `npm run prod:voices-seed -- --publish`.
2. Presenters (about $1.60; with idle clips `-- --videos`, about $4.83): `npm run prod:presenters-generate -- --videos` → `yes`. **Look at every face** (Table Editor → `presenters` → open `<R2_PUBLIC_URL>/<preview_image_key>`). A face that reminds you of anyone known gets remade: `npm run prod:presenters-generate -- --only=<slug> --force`. Then `npm run prod:presenters-generate -- --publish`.
3. If you already checked presenters in development, the production ones are still new pictures: check them again.

#### Step 8 — Emails, errors and analytics

- **Resend:** done in step 3. Until a domain is verified, emails go only to your own Resend account: you get the welcome / ad-ready emails for your account, testers don't. Domain steps (SPF / DKIM): "Later: when you buy a domain".
- **Supabase sign-in emails:** the built-in sender works for you (a member of your Supabase team) with a low hourly limit. Your own sender (Resend SMTP) needs the domain too.
- **Sentry / PostHog:** done in step 3 (production projects). Check after the smoke test: Sentry shows the test error (smoke test step 10), PostHog's **Activity** shows your events after you accept analytics.

#### Step 9 — Spending alerts

- **fal.ai:** spending controls must be switched on for your account first: email support@fal.ai ("Please enable Spending Controls for my account"). Then https://fal.ai/dashboard → **Settings → Usage & Billing → Spending Controls** → add an **alert** (e.g. $10 a day: an email to admins) and a **lock** (e.g. $30 a day: new requests are refused). Until then: keep the prepaid balance small (e.g. $20) and turn auto top-up off on **Usage & Billing**.
- **Prodia:** its docs (checked 2026-12-24) describe no spending limit or alert. Look in app.prodia.com → billing / account settings for one; otherwise keep the plan small and watch the usage page weekly. Prodia only makes cheap draft videos here.
- **OpenRouter:** the key's **Credit limit** (step 3.2), and keep only a small prepaid balance (openrouter.ai/settings/credits; auto top-up off).
- **Railway:** the usage limit (step 6.8).
- **Cloudflare:** dash.cloudflare.com → **Notifications → Add** → **Usage Based Billing** (R2) → a threshold, e.g. 20 GB stored.
- **Vercel Hobby** never bills you (it pauses the site if you go over the free limits). On Pro: **Settings → Billing → Spend Management**.
- **In the app:** `/admin` → overview shows provider cost per day; check it daily during the beta.

#### Step 10 — Smoke test on the live site

Do it in a private / incognito window, on your phone too. Tick each line.

1. ☐ `https://yourbrand-app.vercel.app` loads; videos play muted; the cookie banner appears (with PostHog set). Press F12 → **Console**: no red errors (CSP).
2. ☐ `…/robots.txt` and `…/sitemap.xml` show the vercel.app address (not localhost).
3. ☐ **Sign in with Google** (a test user) → onboarding (tick the AI-content declarations) → `/app`. The credit pill shows **600** trial credits.
4. ☐ **Email code** with your own email (the Supabase team member): the code arrives, sign-in works. (Testers' emails won't arrive yet: no domain.)
5. ☐ **Products → Import from link** with a real shop page → name, price and photos appear. **Upload a photo** → it appears (R2 + CORS work).
6. ☐ **Brand kit → upload a logo** → it shows.
7. ☐ **Create** → pick the product, write the script, presenter, voice → **Generate** (Standard, about 200 credits). The status page moves through Voice → Presenter → B-roll → Assembly within about 5–15 minutes; Railway's log shows `Claimed …` then `Done`.
8. ☐ The ad plays in **Ads**, carries the "AI-generated" label and the trial watermark; **Download** gives an MP4. Credits went down by the ad's price (Billing → history: reserve, then commit).
9. ☐ **Share** the ad → open the share link in another browser → it plays; "Report this ad" sends a report (it shows in `/admin/reports`).
10. ☐ `/admin` opens for you (an email in `ADMIN_EMAILS`) and shows the job and its cost; for another account it shows "not found".
11. ☐ Railway log: every 5 minutes no `Job check failed` line. Vercel → **Settings → Cron Jobs** → after a day, each job shows a successful last run (or click **Run**).
12. ☐ Sentry → project `yourbrand-prod` → **Issues**: empty, or only real problems you can read (file names and lines, thanks to the auth token). Sentry emails you about new issues by default; look once a day during the beta.
13. ☐ Email: the welcome and "ad ready" emails reach your Resend account's inbox.
14. ☐ Headers: `curl -I https://yourbrand-app.vercel.app` shows `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`.
15. ☐ A failure refunds: in `/admin/jobs` the job list has no stuck jobs; if a job failed, Billing shows the refund row.

If a step fails: Vercel → **Deployments → the newest → Logs** (or **Observability → Logs**), Railway → **View logs**, Sentry → **Issues**, and section 8 ("Good to know").

#### Later: moving to Vercel Pro (before anyone pays)

1. Vercel → **Settings → Billing** (team) → **Upgrade to Pro**.
2. In `vercel.json` set the sync-jobs schedule back to every 5 minutes: `"schedule": "*/5 * * * *"`. Commit and push.
3. Railway → worker → **Variables** → delete `CRON_SECRET` (Vercel now runs the job check; keeping both is harmless but doubles the calls) → deploy.
4. Pro adds **Spend Management** (Settings → Billing): set a limit.

#### Later: when you buy a domain

1. **Buy it** (e.g. Cloudflare Registrar: dash.cloudflare.com → **Domain Registration → Register Domains**; or any registrar such as GoDaddy / Hostinger / Namecheap).
2. **DNS at Cloudflare** (needed for the R2 file domain): if you bought it elsewhere, dash.cloudflare.com → **Add a domain** → your domain → Free plan → Cloudflare shows **two nameservers** → at your registrar, replace the domain's nameservers with those two → wait for Cloudflare's "active" email (minutes to a day). Bought at Cloudflare: already done.
3. **Website on Vercel:** project → **Settings → Domains → Add** → `yourdomain.in` (Vercel also offers `www.yourdomain.in` redirecting to it). Vercel shows the DNS records to add (usually an **A** record for `@` and a **CNAME** for `www`). Add exactly those in Cloudflare → **DNS → Records → Add record**, with the **Proxy status** turned **off** (grey cloud, "DNS only"; Vercel handles HTTPS). Wait for "Valid Configuration".
4. **Files on your domain:** R2 bucket → **Settings → Custom Domains → Add** → `files.yourdomain.in` → **Connect Domain** → wait for **Active**.
5. **Emails (Resend):** resend.com/domains → **Add Domain** → `yourdomain.in` (region: the nearest offered) → Resend lists the records: an **MX** and a **TXT (SPF)** record for the `send` subdomain and a **TXT (DKIM)** record named `resend._domainkey`. Add each in Cloudflare DNS (DNS only) → **Verify DNS Records** → "Verified". Also add a **DMARC** record: type TXT, name `_dmarc`, content `v=DMARC1; p=none;` (start with `none`, tighten later).
6. **Sign-in emails from your domain:** Supabase (production) → **Authentication → Emails → SMTP Settings** → enable custom SMTP: host `smtp.resend.com`, port `465`, user `resend`, password = a Resend API key, sender `login@yourdomain.in`, name your brand → **Save**.
7. **Update the settings** (in `.env.production.local`, then on Vercel and Railway):
   - Vercel: `NEXT_PUBLIC_APP_URL=https://yourdomain.in`, `R2_PUBLIC_URL=https://files.yourdomain.in`, `EMAIL_FROM=YourBrand <hello@yourdomain.in>` → **Redeploy**.
   - Railway: `APP_URL=https://yourdomain.in` → deploy.
   - Supabase → URL Configuration: Site URL + Redirect URL `https://yourdomain.in/auth/callback` (keep the vercel.app ones until the switch is done).
   - Google: JavaScript origin `https://yourdomain.in`, authorized domain `yourdomain.in`, home / privacy / terms links → **Publish app**.
   - Turnstile widget: add the hostname `yourdomain.in`. R2 CORS: add `https://yourdomain.in`.
   - `npm run prod:env-check` → the `r2.dev` and `EMAIL_FROM` warnings are gone.
8. **HSTS:** the site tells browsers to use only https for 2 years, also on subdomains: every subdomain you use later needs https (Vercel, R2 and Resend do this).
9. Run the smoke test (step 10) again on the new address.

---

## 5. Environment variables

Every variable is listed here and in `.env.example` (with a comment saying where to find it).
Real values go in **`.env.local`** (already created for you, empty). Git ignores it, so keys are never uploaded.
After editing `.env.local`: restart `npm run dev`, then run `npm run env:check`.

**How the code reads them:** never use `process.env` directly. Use `src/lib/env.ts` (server code) or `src/lib/public-env.ts` (browser code: `publicEnv` only, checked without zod so the checking library doesn't download with every page):

```ts
import { publicEnv, serverEnv } from "@/lib/env";
publicEnv.NEXT_PUBLIC_SUPABASE_URL; // safe in browser + server
serverEnv.FAL_KEY; // server only — throws if used in the browser
```

Each variable is checked (with zod) the first time it is used. If it is missing or wrong you get an error like:
`Environment variable FAL_KEY is not set up correctly: it is missing. Fix: add FAL_KEY=... to .env.local …`

**Public** = visible in the browser (fine for these). **Secret** = server only, never share.

| Variable                         | Type   | Required?                                                                    | Used for                                                                                                                                         | Where to get it                                                                                                     |
| -------------------------------- | ------ | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`            | Public | No (default localhost:3000)                                                  | Site address for links, emails, previews                                                                                                         | You choose: `http://localhost:3000` now, real domain later                                                          |
| `NEXT_PUBLIC_SUPABASE_URL`       | Public | Yes                                                                          | Supabase project address                                                                                                                         | supabase.com → project → Project Settings → Data API → Project URL                                                  |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`  | Public | Yes                                                                          | Browser access to Supabase (RLS applies)                                                                                                         | Project Settings → API Keys → Publishable key (or legacy `anon`)                                                    |
| `SUPABASE_SERVICE_ROLE_KEY`      | Secret | Yes                                                                          | Admin access (bypasses RLS)                                                                                                                      | Project Settings → API Keys → Secret key (or legacy `service_role`)                                                 |
| `FAL_KEY`                        | Secret | Yes                                                                          | Avatars, voice, B-roll, images                                                                                                                   | fal.ai/dashboard/keys → Add key                                                                                     |
| `PRODIA_API_KEY`                 | Secret | Yes                                                                          | Cheap draft videos                                                                                                                               | app.prodia.com/api → Create token (**needs Prodia Pro plan**)                                                       |
| `OPENROUTER_API_KEY`             | Secret | Yes                                                                          | Scripts and hooks                                                                                                                                | openrouter.ai/settings/keys → Create API key                                                                        |
| `OPENROUTER_MODEL`               | Server | No (default `google/gemini-2.5-flash-lite`)                                  | Model for prompt help + text moderation (`src/server/llm.ts`)                                                                                    | openrouter.ai/models → open a model → copy its id                                                                   |
| `R2_ACCOUNT_ID`                  | Secret | Yes                                                                          | Cloudflare account for storage                                                                                                                   | dash.cloudflare.com → R2 Object Storage → Overview → Account details                                                |
| `R2_ACCESS_KEY_ID`               | Secret | Yes                                                                          | Storage login (ID)                                                                                                                               | R2 Overview → API Tokens → Manage → Create Account API token                                                        |
| `R2_SECRET_ACCESS_KEY`           | Secret | Yes                                                                          | Storage login (password)                                                                                                                         | Same screen, shown once                                                                                             |
| `R2_BUCKET`                      | Secret | Yes                                                                          | Bucket name                                                                                                                                      | The name you gave the bucket (e.g. `yourbrand-media`)                                                               |
| `R2_PUBLIC_URL`                  | Secret | Yes                                                                          | Public link prefix for stored files                                                                                                              | Bucket → Settings → Public Development URL (`https://pub-….r2.dev`)                                                 |
| `UPSTASH_REDIS_REST_URL`         | Secret | Yes (on Vercel; empty locally = memory)                                      | Rate limits                                                                                                                                      | console.upstash.com → database → Connect / REST section                                                             |
| `UPSTASH_REDIS_REST_TOKEN`       | Secret | Yes                                                                          | Rate limits                                                                                                                                      | Same section (normal token, not read-only)                                                                          |
| `RESEND_API_KEY`                 | Secret | Yes (for any email)                                                          | Sending email: reports, welcome, ad ready / failed, low credits, plan activated, monthly summary. Empty = emails are queued and marked "skipped" | resend.com/api-keys → Create API Key                                                                                |
| `EMAIL_FROM`                     | Secret | No (Resend's test sender if empty) — needed before real customers get emails | Who our emails come from (replies go to `siteConfig.supportEmail`)                                                                               | A sender on a domain verified at resend.com/domains, e.g. `YourBrand <hello@yourbrand.com>`                         |
| `ADMIN_EMAIL`                    | Secret | Yes (reports)                                                                | Where abuse reports are emailed. Also the admin while `ADMIN_EMAILS` is empty                                                                    | Your own inbox (while `EMAIL_FROM` is empty: your Resend account's email)                                           |
| `ADMIN_EMAILS`                   | Secret | No (empty = only `ADMIN_EMAIL`)                                              | Who may open the admin panel `/admin`: sign-in emails separated by commas. Admins can't be suspended                                             | Your own list, e.g. `you@yourbrand.com,partner@yourbrand.com`                                                       |
| `NEXT_PUBLIC_SENTRY_DSN`         | Public | No (off if empty)                                                            | Error reports from the browser, the server and (as `SENTRY_DSN`) the render worker                                                               | sentry.io → project → Settings → Client Keys (DSN)                                                                  |
| `SENTRY_AUTH_TOKEN`              | Secret | No (no source maps if empty) — set on Vercel only                            | Uploads source maps at build time, so errors show our real code lines                                                                            | sentry.io → Settings → Auth Tokens → Create (Organization token, `sntrys_…`)                                        |
| `SENTRY_ORG`                     | Server | With `SENTRY_AUTH_TOKEN`                                                     | Which Sentry organization gets the source maps                                                                                                   | sentry.io → Settings → General → Organization slug                                                                  |
| `SENTRY_PROJECT`                 | Server | With `SENTRY_AUTH_TOKEN`                                                     | Which Sentry project gets the source maps                                                                                                        | sentry.io → project → Settings → General → Project slug                                                             |
| `NEXT_PUBLIC_POSTHOG_KEY`        | Public | No (off if empty; the cookie banner shows only when set)                     | Analytics (only for visitors who accept)                                                                                                         | PostHog → Settings → Project → Project API key (`phc_…`)                                                            |
| `NEXT_PUBLIC_POSTHOG_HOST`       | Public | No (default US)                                                              | Analytics server                                                                                                                                 | `https://us.i.posthog.com` or `https://eu.i.posthog.com`                                                            |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public | No (no check if empty)                                                       | "Are you human" check on email sign-in                                                                                                           | dash.cloudflare.com → Turnstile → your widget → Site Key (its Secret Key goes into Supabase, see Setup A.4)         |
| `WEBHOOK_SECRET`                 | Secret | Yes                                                                          | Proves webhook calls are for our jobs                                                                                                            | Make it yourself (32+ random characters, command below)                                                             |
| `WORKER_SECRET`                  | Secret | Yes                                                                          | Proves calls to `/api/worker/callback` come from our render worker                                                                               | Make it yourself (different from `WEBHOOK_SECRET`); same value in the worker's settings                             |
| `CRON_SECRET`                    | Secret | Yes                                                                          | Lets only the scheduler run the job sync                                                                                                         | Make it yourself (32+ random characters); same value in Vercel                                                      |
| `WEBHOOK_BASE_URL`               | Secret | No                                                                           | Public address for webhooks (a tunnel)                                                                                                           | Empty in production; your tunnel's https address when testing locally                                               |
| `E2E_FAKE_SERVICES_URL`          | Server | No — **never** in `.env.local` or Vercel                                     | End-to-end tests only: sends every outside call (fal, OpenRouter, R2, emails, shop pages) to the fake server                                     | Set by GitHub Actions (`http://127.0.0.1:4010`); only an address on the same machine is accepted, refused on Vercel |

Make a random secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Render worker settings** (a separate list: `worker/.env.example`, copied to `worker/.env` for local runs, or Railway → service → Variables): `SUPABASE_URL` (= `NEXT_PUBLIC_SUPABASE_URL`), `SUPABASE_SERVICE_ROLE_KEY`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET` (same values as the app), `APP_URL` (the app's address, for the callback), `WORKER_SECRET` (same as the app); optional `WORKER_ID`, `POLL_INTERVAL_MS`, `TEMP_DIR`, `FFMPEG_PATH`, `FFPROBE_PATH`, `SENTRY_DSN` (the same DSN as `NEXT_PUBLIC_SENTRY_DSN`: error reports from the worker), `CRON_SECRET` (the same as the app's: the worker then calls `/api/cron/sync-jobs` every `SYNC_JOBS_EVERY_MINUTES`, default 5; needed on Vercel's free plan), `PORT` (set by Railway: the health check `GET /health`). On Railway also `RAILWAY_DOCKERFILE_PATH=worker/Dockerfile` and `RAILWAY_DEPLOYMENT_DRAINING_SECONDS=30`.

**On Vercel / Railway:** the live site's values live in `.env.production.local` on your computer (checked by `npm run prod:env-check`) and are pasted into Vercel's Settings → Environment Variables; see "Going live (production) — step by step". Changing a `NEXT_PUBLIC_` value needs a new deploy (they are baked in at build time).

---

## 6. Features built

- Next.js app skeleton, dark-only theme.
- Temporary home page showing "YourBrand — setup works" (brand name read from `config/site.ts`).
- Design system: colours, fonts, 17 components, 4 motion helpers.
- Hidden review page at `/design`.
- Env variable checking (`src/lib/env.ts`, `npm run env:check`).
- Marketing layout for all public pages: sticky glass navbar (more solid on scroll), full-screen animated mobile menu, footer with link columns, social icons, current year and "Made in India" line. Skip-to-content link for keyboard users.
- Landing hero on `/`: gradient headline, sub-headline, product-link form (goes to `/signup?url=…`), trust row (Meta / Instagram / YouTube), stats (20s ads, 3 languages, 5 variations), and a 3-column auto-scrolling wall of phone mockups playing sample ads.

### Replacing the sample ads with real ones

1. Export each ad as a vertical **MP4** (9:16, H.264, no sound needed, ideally under 2 MB and 6–15 s) and a **poster JPG** (its first frame).
2. Put both in `public/samples/` (e.g. `serum-hinglish.mp4` + `serum-hinglish.jpg`).
3. Edit `config/samples.ts`: change `title`, `category`, `language`, `video` and `poster` for each entry. Keep 9 entries (3 per column) or a multiple of 3.
4. Delete the old placeholder files. Placeholder poster command (if ever needed): `ffmpeg -ss 0.5 -i ad.mp4 -frames:v 1 -q:v 5 ad.jpg`.

To change the hero words (headline, sub-headline, stats, trust row): edit `config/landing.ts`.

- **How it works** section (`/#how-it-works`): 4 numbered step cards that reveal one by one (gradient line draws across them on desktop), each with a small picture.
- **"Try the flow" demo card** under the steps. Clicking **See it work** plays a ~10-second scripted animation: the product URL types itself → product card (image, title, price) → 3 AI hooks appear one by one → one hook is picked → a presenter is selected → the phone "renders" with a progress bar → the sample video plays with the picked hook as its caption. **No API calls, nothing is sent anywhere.** Click **Replay** to run it again.
  - Change the demo's product, hooks, presenters, language or video in `demoContent` in `config/landing.ts` (`sampleId` picks the video from `config/samples.ts`). Hooks must follow the script rules (no fake testimonials, medical or income claims).
  - Presenters show initials until real AI-generated presenter faces exist.
  - The demo store uses the reserved `.example` domain so it can never point at a real shop.

**Landing page order:** Hero → How it works (+ demo) → Showcase (first 8 ads) → Features → Use cases → Languages → Compare → Pricing → Final CTA → footer. Each section has an id, so `/#showcase`, `/#features`, `/#use-cases`, `/#languages`, `/#compare`, `/#pricing` jump straight to it.

- **Features bento grid** (`#features`): 10 glass cards in an uneven grid (big presenters card, wide voices / captions / festivals cards with small animated pictures). Cards lift, glow and tilt their icon on hover.
- **Use-case tabs** (`#use-cases`): Beauty & skincare, Fashion, Food & beverage, Gadgets, Agencies. Each tab shows a sample ad video, a short pitch and 3 ✓ benefits. Keyboard: arrow keys move between tabs.
- **"Speak your customer's language"** (`#languages`): English / हिंदी / Hinglish switcher swaps the phone video and the caption (captions carry the right `lang` so screen readers pronounce them correctly).
- **Comparison table** (`#compare`): brand vs creator-made UGC vs other AI UGC tools — price per ad, time, languages, variations — with a footnote explaining every price. Scrolls sideways on small phones.
- **Final CTA band**: gradient band with "Start free" (→ `/signup`) and "See pricing" (→ `/pricing`).

**Where to change things**

| What                                    | Where                                                                                                                 |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Any landing-page text, prices or claims | `config/landing.ts` (`featuresContent`, `useCasesContent`, `languageContent`, `comparisonContent`, `finalCtaContent`) |
| Which video each use-case tab shows     | `sampleId` in `useCasesContent` (ids from `config/samples.ts`)                                                        |
| The three language videos               | `languageSamples` in `config/samples.ts` (files `public/samples/lang-*.mp4/.jpg`)                                     |
| Card sizes / icons of the features grid | `layout` at the top of `src/components/marketing/features-bento.tsx`                                                  |

### Sign-in and onboarding

- **`/login` and `/signup`:** split layout — form on the left, the looping sample-ad wall on the right (large screens; phones get just the form). Two ways in: **Continue with Google**, or **email → 6-digit code** (new emails get an account automatically, no password). The code box accepts paste / phone auto-fill and signs in as soon as 6 digits are in; "Send a new code" unlocks after 60 seconds. `/signup?url=…&plan=…` shows the product link and plan picked on the home / pricing page and carries them through sign-in and onboarding to `/app?url=…&plan=…`.
- **Protected pages (`src/proxy.ts`):** signed-out visitors on `/app/*`, `/admin/*` or `/onboarding` go to `/login?next=<page>` and come back after signing in; signed-in users opening `/login` or `/signup` go to their dashboard. The proxy also keeps the session fresh. (Next.js 16 renamed "middleware" to "proxy".) `?next=` only accepts our own pages, so a crafted link can't send users to another site.
- **Onboarding (`/onboarding`, 3 steps with a progress bar):** 1) name, brand / company name, role (brand owner, marketer, agency); 2) country (sets INR or USD) and main category; 3) accept the AI-content declaration and the Acceptable Use Policy (both required, with links). Then one database function (`complete_onboarding`, called only by the server) saves the profile and both declarations (with version, IP and browser), creates the workspace with the user as owner, and adds the **600 free-trial credits** to the ledger (type `trial`) — all or nothing, and a double click can't create two workspaces. The user then lands on `/app` (keeping `?url=` / `?plan=`).
- **`/app`:** see "App shell and dashboard" below. Every `/app` page checks the user and sends unfinished accounts to onboarding (`requireOnboardedUser()` in `src/server/account.ts`).
- **Texts and choices** (roles, categories, countries, declaration wording and version): `config/onboarding.ts`.

### App shell and dashboard (`/app`)

- **Sidebar (computers, `lg` and up):** Create ad (gradient, stands out), My ads, Products, Presenters, Brand kit, Image studio, Templates, Billing & credits, Settings. **Collapse** at the bottom shrinks it to icons (names appear as tooltips); the browser remembers the choice. The current page is highlighted.
- **Phones and tablets:** a bottom tab bar with Create ad, My ads, Products, Presenters and **More** (a sheet from the bottom with the other 5). It leaves room for the iPhone home bar.
- **Top bar:** **Search** (the command palette, Ctrl / ⌘ + K; see "Polish"), workspace switcher (brand initials + name; lists every workspace you belong to and switches with one click), **live credit balance** (updates by itself within a second when credits are added, reserved or refunded — Supabase Realtime on the credit ledger), **Buy credits** (→ Billing), notifications bell (empty for now: "You're all caught up"), and your avatar menu (Settings, Billing & credits, Help & support, Sign out).
- **`/app` home:** greeting by the visitor's own clock ("Good morning, Priya"), **Get set up** checklist (brand kit → first product → first ad; ticks itself from real data and hides when all 3 are done), **paste a product link** box (opens Create ad with the link; pre-filled from sign-up's `?url=`), **Recent ads**, a **credits used, last 14 days** mini bar chart (hover a bar for the day's number; screen readers get a table), and **Ad templates for right now** (the templates trending now, then evergreen picks like New launch and Unboxing; see "Ad templates").
- **Section pages:** each shows real data when there is some (ads, products, brand kits, presenters, credit history, plan) and a friendly **empty state** otherwise, with a **loading skeleton** in the same shape while data loads. Templates lists the 17 ad templates (see "Ad templates"). Billing shows the balance, current plan (free trial), the 3 plans (buttons say "Coming soon" — no payment provider yet) and every credit in and out. Settings shows profile and workspace details and Sign out.
- **Not built yet (later prompts):** real notifications, editing settings, payments. (The ad studio, product import and image studio were built later: see their sections.)
- **Where to change things:** section names / order / phone tabs / checklist → `config/app.ts`; ad templates → `config/templates.ts`; icons → `src/components/dashboard/nav-icons.tsx`; app data queries → `src/server/dashboard.ts`.

### Credit system (how credits move)

Credits are like a prepaid wallet. Every change is one row in `credit_ledger` (a bank statement that is never edited), and the **balance is simply the sum of all rows**. Only trusted server code can change it, through 6 Postgres functions (`supabase/migrations/20261217150000_credit_functions.sql`), wrapped for TypeScript in `src/server/credits.ts`:

| Function (TypeScript)                | What it does, simply                                                                                                                                                                                                                                                              |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `get_balance` (`getBalance`)         | Adds up the ledger: credits you can use right now.                                                                                                                                                                                                                                |
| `reserve_credits` (`reserveCredits`) | When a job starts: "put 200 credits on hold". Writes a −200 row. Refuses with **INSUFFICIENT_CREDITS** if the balance is too low. Calling it twice for the same job doesn't charge twice.                                                                                         |
| `commit_credits` (`commitCredits`)   | The job worked: the hold becomes a real spend (a 0-credit "commit" row closes it). Safe to call twice.                                                                                                                                                                            |
| `refund_credits` (`refundCredits`)   | The job failed: the 200 come back (+200 "refund" row, with the reason). **Never twice** — a second call just says "already refunded". A finished (committed) job can't be refunded, and a refunded one can't be committed.                                                        |
| `grant_credits` (`grantCredits`)     | Adds credits: `topup` from a payment / plan renewal (one top-up per payment, even if the payment webhook arrives twice) or `grant` by an admin (can also remove credits; needs a reason; never below 0). Logged in the audit log.                                                 |
| `has_trial_only` (`hasTrialOnly`)    | "Has this workspace only ever had free-trial credits?" While yes: **only Standard ads** (HD/Premium are refused with TRIAL_STANDARD_ONLY) and every ad is **watermarked** (reserve sets `ad_variants.watermarked`). The first paid top-up (or positive admin grant) turns it off. |

- **No double spending:** each function first locks the workspace, so two requests at the same moment run one after the other — they can't both spend the last 200 credits.
- **Errors** are short codes (INSUFFICIENT_CREDITS, TRIAL_STANDARD_ONLY, NO_RESERVATION, …) with a sentence for people; in TypeScript they arrive as a `CreditError` with `.code` and `.message`.
- **Security:** only the service role may call these functions; signed-in users and visitors get "permission denied" (tested).
- **Price of an order — `estimateCredits(adConfig)`:** reads prices from the `models` table (never hard-coded) and adds up: ads (variations × tier price) + extra hooks (variations × hooks × hook price) + other languages (every finished video × extra languages × language price). Example: 2 HD ads with 2 extra hooks in English + Hindi = 2×400 + 4×50 + 6×50 = **1,300 credits**. Limits per order: 5 variations, 5 extra hooks each, 4 languages. The maths lives in `src/lib/credit-estimate.ts` (works in the browser too).
- **Prices come from the tier presets** (see "AI model catalog" below): a tier costs what its preset's presenter model costs (`credits`, `credits_per_hook`); other languages cost the lip-sync model's `credits`. These match `creditCosts` in `config/pricing.ts` (a unit test checks the numbers).

### Billing (`/app/billing`, `/admin/billing`)

No payment company is chosen yet, so billing is built to work with any of them. Today it runs in **"manual" mode**: people contact us, pay by UPI, and you (the admin) record the payment. When a payment company is picked, only one new file is needed.

- **How it fits together** (`src/server/billing/`):
  - `types.ts` — the `PaymentProvider` interface every payment company implements: `createCheckout(item, workspace, currency)`, `handleWebhook(request)`, `cancelSubscription()`, `getPortalUrl()`.
  - `records.ts` — what any provider writes, through Postgres functions (one transaction each, service role only): `record_plan_payment`, `record_topup_payment`, `cancel_subscription`, plus the daily `close_ended_subscriptions` + `expire_due_credits`. Recording the same payment twice changes nothing (matched by provider + payment reference).
  - `manual.ts` — the provider in use: the buy buttons show a "Payments coming soon — contact us on WhatsApp or email" box with the request already written (plan / pack, price, workspace, account email); the admin's `activatePlan`, `addTopUp`, `grantBonus`.
  - `index.ts` — `getPaymentProvider()` picks the provider named in `config/billing.ts` (`paymentProviderId`).
- **Plans** come from `config/pricing.ts` (the `plans` table is filled from it automatically before each plan payment). Paying for a plan starts its month and adds its credits. Paying for the same plan again before the month ends adds the _next_ month (no days lost). A plan that isn't renewed becomes **Payment due** after its month, then **ended** after 7 grace days (`renewalGraceDays`). Cancelling keeps the plan until its month ends (or ends it now).
- **Top-up packs** (`topUpPacks` in `config/pricing.ts`): 500 credits ₹649 / $9, 1,500 credits ₹1,799 / $25, 4,000 credits ₹4,399 / $59. Slightly dearer per credit than the plans, so plans stay the better deal.
- **When credits expire (decided 2026-12-19)** — `creditValidity` in `config/pricing.ts`, also stated in the Terms, Refund Policy and pricing FAQ:

  | Credits                      | How long they last                                             |
  | ---------------------------- | -------------------------------------------------------------- |
  | Plan credits                 | Their month **+ 1 more month** (unused credits roll over once) |
  | Top-up packs                 | 12 months                                                      |
  | Free trial                   | 14 days (set by the database when the trial is given)          |
  | Bonus credits from the admin | Never expire                                                   |

  Spending always uses the credits that expire first, so expiry only takes what is really left of an old batch. Each credit row that adds credits carries `expires_at`; the daily cron (`GET /api/cron/billing`, 00:30 UTC = 6 am India, Bearer `CRON_SECRET`) adds one "Credits expired" row per workspace (the ledger stays append-only) and marks handled batches in `credit_lot_expiries`.

- **`/app/billing`**: balance ("about X standard ads", "N of them expire on …"), current plan (Free trial / plan with "paid until", "Cancelled: ends on …", "Payment due"), plan cards and top-up packs with **Upgrade / Renew / Switch / Buy** (→ the contact box), the plan rollover rule, **Credit history** (filters "Show" — everything / credits added / spent / refunds / bonus / expired — and "When" — 30 days / 90 days / 12 months / all time, in the address; 25 rows a page with Newer / Older; each row says what it was, e.g. "Held for a job: AI presenter video", and "Valid until …" for credits that expire), **Invoices** (payments so far; invoice PDFs come with the payment company).
- **Low-credit banner**: under the top bar on every app page while the balance is below 200 (`lowCreditThreshold` = one standard ad), live, with "Get more credits"; × hides it until the next page load.
- **`/admin/billing`** (only for admins: `ADMIN_EMAILS`; everyone else gets "page not found"): search a workspace by owner email, name or id → its balance, plan, latest credits and payments, and forms to **record a plan payment** (plan, currency, amount received — the plan price is filled in, UPI reference / UTR), **record a top-up**, **give bonus credits** (or a negative correction, with a note the customer sees) and **cancel** (end with its month / now). Every change is in `audit_log` with you as the actor.
- **Contact details** for the coming-soon box: `siteConfig.supportEmail` and `siteConfig.whatsappNumber` in `config/site.ts` (WhatsApp is shown only when the number is filled in).
- **Adding a payment company later:** write `src/server/billing/<name>.ts` implementing `PaymentProvider` (its checkout opens the company's payment page; its webhook — `POST /api/webhooks/billing` — checks the signature and calls `recordPlanPayment` / `recordTopUpPayment`), add it to `index.ts`, switch `paymentProviderId`. Ask before adding the paid service.

### Polish: movement, feedback and the keyboard

**Command palette (Ctrl + K, or ⌘ K on a Mac; the Search button; on phones: More → Search).** Type to jump to a section, an ad, a draft, a product, a template or another workspace, or to run an action (add a product, buy credits, credit history, email preferences, help, sign out). ↑ ↓ choose, Enter opens, Esc closes. Ads and products are searched on the server, in your workspace only (`src/server/search.ts`). Search words and actions: `config/commands.ts`.

**Keyboard shortcuts in the create-ad wizard** (press **?** or the small keyboard button for the list):

| Keys             | What happens                                                                                                 |
| ---------------- | ------------------------------------------------------------------------------------------------------------ |
| Ctrl / ⌘ + Enter | Next step, also while typing. On Review it only moves to the Generate button: it never spends credits itself |
| Ctrl / ⌘ + S     | Save the draft now                                                                                           |
| N / B            | Next step / back one step                                                                                    |
| 1 – 7            | Open a step (a step you can't reach yet says what is missing)                                                |
| ?                | Show the list, with a switch to turn the one-key shortcuts off                                               |

One-key shortcuts never work while you type in a field or while a dialog is open.

**Instant changes ("optimistic").** The screen changes at once and the server follows. If the server refuses, the change is undone and a red message says why:

- favourite presenters, ad names, email switches, drafts, brand-kit logos;
- deleting ads, products, images / videos and brand kits: you are back on the list at once and the item is gone. Example: deleting an ad that is still being made brings it back with "Part of this ad is still being made".

**Messages (toasts).** Every action says how it went. They show at the top, just under the header, so they never cover the buttons or the phone tab bar.

**First ad.** When a workspace's first ad finishes: confetti and "Your first ad is ready!", once (remembered in the browser; also when the ad finished while you were away). With reduced motion: only the message.

**Movement.** Pages fade in; opening a card slides forward and "← All ads" slides back (the browser's own Back button switches without a slide). The sidebar and bars stay still. Cards lift a little under the mouse. Credit numbers count up or down when they change (top bar, home, Billing, Review, More variations, the pricing calculator).

**Loading.** Each page has a grey placeholder with the same boxes, columns and gaps as the real page (`src/components/dashboard/skeletons.tsx`), so little moves when the data arrives.

**Reduced motion.** With "reduce motion" on in Windows / macOS / the phone, all of this is still: no slides, no lift, no counting, no confetti, no spinning.

### Phones, tablets and slow networks

**Touch sizes.** Everything you can tap is at least 44 × 44 px on phones, on tablets and on any touch screen; with a mouse on a computer the sizes are as before. It is one Tailwind variant, `touch:` (`src/app/globals.css`): `h-10 touch:h-11`. The shared buttons, fields, menus, tabs, switches and filter buttons already have it. Links inside a sentence are the exception.

**Bottom sheets.** Every dialog (`src/components/ui/dialog.tsx`) is a sheet at the bottom of the screen on phones: as wide as the screen, its buttons always visible, long ones scroll, and it moves up with the on-screen keyboard. From 640 px up it is the window in the middle, as before.

**Create-ad wizard.** Back and the next step's button stay above the tab bar on all 7 steps; on phones the main button fills the bar. On Review the bar also says why Generate is off ("Finish script first.", "Not enough credits for this ad.").

**Preview videos** (home, showcase, use cases, templates, the wizard's quality examples). `LazyVideo` decides by itself:

| Where                                    | What plays                                                              |
| ---------------------------------------- | ----------------------------------------------------------------------- |
| Phones, tablets, mobile data, 3G         | only the one most in view, after you stop scrolling; pictures elsewhere |
| "Data saver" on, or a 2G-like connection | nothing: pictures only, no video is downloaded                          |
| Computer on a normal connection          | every one on the screen, as before                                      |
| While you watch a video with sound       | no previews                                                             |

iPhones don't tell websites whether they are on mobile data, so a phone always gets "one at a time". In My ads a tap just opens the ad (no preview download).

**Video players** (`src/components/ads/video-player.tsx`; ad page, share page, showcase, image studio): "Loading video…", after 8 seconds "Slow connection, still loading…", "Try again" when a file can't load, never two with sound at once, and on a slow connection nothing downloads before you press play.

**Slow or lost connection.** A thin line at the top from the tap on a link until the new page is there (after 6 seconds also in words); a message in `/app` while the phone is offline and when it is back; "1.2 MB of 4 MB" and a "keep this page open" note for uploads; a "This page didn't load" page with **Try again** (`error.tsx`), with the menu still there in `/app`.

### Speed and accessibility

**How the site stays fast**

| What                        | How                                                                                                                                                                                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marketing pages             | Built ahead of time and cached: ○ static, or ◐ static with a small live part (the INR / USD price), refreshed daily. `npm run build` prints which page is which.                                                                                            |
| JavaScript on the home page | 323 KB (gzip), was 377 KB: the zod checking library no longer downloads with every page (`src/lib/public-env.ts`, `product-url.ts` use plain checks), and the animation library loads its moving parts after the page shows (`LazyMotion`).                 |
| First thing you see         | The hero heading and text show at once (no fade-in); the badge, link box and videos rise in with CSS, before any JavaScript.                                                                                                                                |
| Glows and glass             | Soft glows are plain gradients (`glow-blob`), cards have no blur filter (`glass`): blur filters cost a phone up to about a second of work on the home page. Bars that content scrolls under (the scrolled navbar, the app's bars, dialogs) keep their blur. |
| Preview videos              | Nothing downloads until a video is near the screen (`preload="none"`); the poster is a lazy, resized picture (`next/image`: WebP, the right width for the screen).                                                                                          |
| Pictures                    | Every picture uses `next/image` (resized, WebP, lazy). R2 files are allowed in `next.config.ts` from `R2_PUBLIC_URL`. Pages that show R2 files connect to it early (`MediaPreconnect`).                                                                     |
| Dashboard                   | Each page downloads only its own code. The command palette's list downloads when the browser is idle (or on Ctrl+K); the first-ad confetti only when it fires. Charts are a small hand-made component (no chart library).                                   |

**Scores (home page, measured 2026-12-23 on this laptop, production build)**

| Lighthouse run                                   | Performance | Accessibility | Best Practices | SEO |
| ------------------------------------------------ | ----------- | ------------- | -------------- | --- |
| Mobile, default (CPU slowed 4×)                  | 56–67       | 100           | 100            | 100 |
| Mobile, CPU slowed 2× (matches a normal test PC) | 73–81       | 100           | 100            | 100 |
| Desktop                                          | 63–78       | 100           | 100            | 100 |

This laptop's CPU scores 250–950 in Lighthouse's own speed test, below the 1,000 it expects, and Lighthouse then warns that Performance comes out too low. PageSpeed Insights (pagespeed.web.dev) on the deployed site is the real number; expect it to be close to the "2×" row on mobile and higher on desktop. 90+ on mobile was **not** reached on this laptop: most of the remaining time is the browser laying out and painting a long page with many pictures and moving parts, plus starting React (323 KB of JavaScript). Getting there would mean a shorter home page or fewer moving parts above the fold (a design decision, not done here).

**Accessibility**

- Every public page scores 100 in Lighthouse's Accessibility check (`/login` and share pages score lower on SEO only because they are deliberately hidden from search engines).
- Text colours are checked for contrast on every dark surface (at least 4.5 : 1, also on the tinted glass cards): grey text is `#a1a1ae`, red text `#fb7185`.
- Showcase ads have captions (`public/showcase/<id>.vtt`), shown in the player by default.
- A link's name for screen readers contains its visible words (showcase tiles), headings never skip a level, the "Skip to content" link, focus rings on everything you can Tab to, and a "Page not found" page with our look (`src/app/not-found.tsx`).

**Vercel picture resizing costs.** `next/image` resizes pictures on Vercel, and Vercel counts how many different pictures it resizes per month (the Hobby plan has a free amount; check "Image Optimization" in Vercel's Usage page). Resized pictures are kept 31 days (`minimumCacheTTL`) and only one quality is used, so each picture is resized only a few times. If it ever costs too much: set `images: { unoptimized: true }` in `next.config.ts` (pictures are then sent as they are).

**After setting `R2_PUBLIC_URL`** (or changing it), redeploy: the allowed picture address is read when the app is built. Without it, R2 pictures don't show in `next/image`.

### Error tracking and analytics (Sentry + PostHog)

Two free-tier services, both off until their keys are set:

- **Sentry** collects errors (crashes, failed pages, failed render tasks) from the browser, the server and the render worker, so you hear about a problem before a customer emails you.
- **PostHog** counts visits and the steps people take (signed up, made an ad, paid), so you can see where people drop off. **Only for visitors who click "Accept analytics"** in the cookie banner.

**What is sent, and what never is**

|           | Sentry (errors)                                                                                                                            | PostHog (analytics)                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| When      | Always (no personal data, so no consent needed)                                                                                            | Only after "Accept analytics"; nothing loads before that                          |
| Who       | No user id, no email, no IP address                                                                                                        | Our user id (a random number) after sign-in; never the name or email              |
| Addresses | Page address without the part after `?` (except campaign tags)                                                                             | Same: only `utm_*`, `plan`, `template`, `ref` are kept, everywhere in the event   |
| Secrets   | Removed before sending: passwords, keys, tokens, signed links, emails, phone numbers, cookies, request bodies (`src/lib/scrub.ts`, tested) | Never collected: no clicks, no typing, no session videos, no surveys, no heatmaps |

**The cookie banner.** Shows at the bottom of every page until the visitor answers. "Accept analytics" and "Only necessary" are the same size (saying no is as easy as yes). The answer is kept for 180 days in the `analytics_consent` cookie and, for signed-in people, in their profile, so events the server sends later (ad ready, payment) follow the same answer. "Cookie settings" (footer, and Settings → Your profile) shows the banner again. "Only necessary" after a "yes" deletes PostHog's cookie and saved data in the browser. Signing out makes the browser forget the person, so the next visitor on that device isn't counted as them. The Privacy Policy (section 10, Cookies) explains all this.

**Events** (all sent by the server, so ad blockers don't lose them; names and properties in `config/analytics.ts`)

| Event                 | When                                                             | Properties                                                                                                                                        |
| --------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `$pageview`           | Every page (browser, PostHog's own)                              | page address (cleaned)                                                                                                                            |
| `signup`              | First sign-in of a new person                                    | `method` (google / email)                                                                                                                         |
| `onboarding_complete` | Onboarding finished                                              | `category`, `country`, `job_role`, `trial`                                                                                                        |
| `product_imported`    | A product saved from a link or by hand                           | `method` (link / manual), `source` (shop type), `photos`                                                                                          |
| `script_generated`    | Scripts written in the wizard                                    | `language`, `length_seconds`, `hook_styles`                                                                                                       |
| `ad_generate_clicked` | Generate pressed and the ad started (credits held)               | `tier`, `variations`, `credits`, `formats`, `language`, `template`, `trial`                                                                       |
| `ad_ready`            | Every version of an ad finished (once per outcome)               | `render_seconds` (wait from the order to ready), `order` (first = the ad, more = hooks / translations added later), `versions`, `formats`, `tier` |
| `ad_failed`           | An ad ended with a version that needs a retry (once per outcome) | `model` (the AI model that failed, or `render`), `reason` (the error, cleaned, 160 characters), `failed_versions`, `ready_versions`               |
| `download`            | A video, A/B pack or studio image downloaded                     | `kind` (video / ab_pack / image), `format`                                                                                                        |
| `share`               | A public share link made                                         | —                                                                                                                                                 |
| `upgrade_clicked`     | A buy button on `/app/billing`                                   | `kind` (plan / topup), `item`, `currency`                                                                                                         |
| `template_used`       | A new draft started from a template                              | `template`                                                                                                                                        |
| `payment_completed`   | A plan or top-up payment recorded (the funnel's "paid" step)     | `kind`, `item`, `amount`, `currency`, `provider`                                                                                                  |
| `invite_redeemed`     | An invite code added bonus credits                               | `credits`, `at` (onboarding / billing)                                                                                                            |
| `referral_rewarded`   | A referred friend's first ad finished (sent for the friend)      | `credits`                                                                                                                                         |
| `feedback_sent`       | The in-app feedback form was sent                                | `screenshot` (true / false)                                                                                                                       |

Every server event also carries `source: server`. Events go to the person (their user id); a payment goes to each owner of the workspace.

**How it is built** (for a developer)

- Browser: `src/instrumentation-client.ts` loads Sentry (`src/lib/monitoring-client.ts`) and, with consent, PostHog (`src/lib/analytics-client.ts`) when the browser is idle, as separate downloads: the home page's JavaScript didn't grow (322 KB gzip; Sentry and PostHog download later). Errors from before Sentry is ready are kept and sent once it is.
- Server: `src/instrumentation.ts` + `src/sentry.server.config.ts` (also every `console.error`); events with `track()` (`src/server/analytics.ts`, `posthog-node`, sent after the response, never slows a click, never throws). Once-only events (ad ready / failed) use the `analytics_once` table.
- Worker: `worker/src/monitoring.ts` (`@sentry/node`), failed tasks tagged with the task id, kind and format; a blocked safety check is not reported (it is the check doing its job).
- Privacy settings shared by all three: `src/lib/sentry-options.ts` + `src/lib/scrub.ts`.
- Source maps: uploaded to Sentry during `npm run build` when `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` are set, then deleted from the build, so visitors can't download our source code. The worker's map ships inside its Docker image (Node reads it with `--enable-source-maps`), so its errors show TypeScript lines without an upload.

**Set up Sentry (once, free "Developer" plan)**

1. sentry.io → sign up → **Create project** → platform **Next.js** → name it (e.g. `yourbrand-web`). Skip the wizard's install command (it's already installed).
2. Project → Settings → **Client Keys (DSN)** → copy the DSN → `NEXT_PUBLIC_SENTRY_DSN` in `.env.local` and on Vercel.
3. Settings → Developer Settings → **Organization Tokens** → **Create New Token** → copy (`sntrys_…`) → `SENTRY_AUTH_TOKEN` on **Vercel only** (secret). Also on Vercel: `SENTRY_ORG` (organization slug, Settings → General) and `SENTRY_PROJECT` (the project's slug).
4. Railway → render worker service → Variables → `SENTRY_DSN` = the same DSN.
5. Project → Settings → **Security & Privacy**: turn on **Data Scrubber** and **Prevent Storing of IP Addresses** (a second safety net on Sentry's side).
6. Alerts → **Create Alert** → "Issues" → "A new issue is created" → email you. Now every new kind of error emails you once.

**Set up PostHog (once, free plan: 1 million events a month)**

1. posthog.com → sign up → choose the **EU** or **US** cloud (EU keeps data in Europe; set `NEXT_PUBLIC_POSTHOG_HOST` to `https://eu.i.posthog.com` for EU) → create a project.
2. Settings → Project → copy the **Project API key** (`phc_…`) → `NEXT_PUBLIC_POSTHOG_KEY` in `.env.local` and on Vercel. Redeploy (it is baked in at build time). The cookie banner starts showing.
3. Settings → Project → **IP data capture** → turn on **Discard client IP data**. (The app doesn't send it, but PostHog would otherwise see the visitor's IP from the connection.)
4. Settings → Project → **Autocapture & heatmaps**, **Session replay**, **Surveys**: leave them off (the app turns them off too).
5. Optional: Settings → Project → **Filter out internal and test users** → add the filter `$host` does not equal `localhost:3000`, so your own testing on your computer doesn't count. Then turn on "Filter out internal and test users" in each insight.

**Funnel guide: visit → signup → first ad → paid**

This shows how many visitors become customers, and where most of them stop.

1. PostHog → **Product analytics** → **+ New insight** → **Funnel**.
2. Add four steps:
   1. `Pageview` (PostHog's `$pageview`), name it "Visit". Optional filter: _Current URL_ doesn't contain `/app`, so only website visits count.
   2. `signup`, name it "Signed up".
   3. `ad_ready`, name it "First ad". Add a filter `order` = `first` (hooks added later don't count again).
   4. `payment_completed`, name it "Paid".
3. **Conversion window:** 30 days (Settings of the funnel → "Conversion window limit"). People who take longer count as dropped.
4. **Step order:** "Sequential" (the default).
5. Date range: "Last 30 days" → **Save** as "Main funnel" → **Add to dashboard** → new dashboard "Growth".
6. Read it: each bar is how many people reached that step; the % between bars is the conversion. The biggest drop is where to work next (e.g. many sign-ups but few first ads = the wizard is too hard, or the trial credits don't last).
7. Click a bar → **Breakdown** by `utm_source` (which campaign brings people who actually pay), `method` on the signup step (Google vs email), or `$device_type` (phone vs computer).
8. Click the drop-off part of a bar → **View persons** to see who stopped there (user ids; look them up in `/admin/users`).

More useful insights for the same dashboard:

- **Generate → ready:** Funnel `ad_generate_clicked` → `ad_ready` (window 1 day). Below ~95% means ads are failing: compare with a **Trends** insight of `ad_failed`, broken down by `model`.
- **Render time:** Trends → `ad_ready` → measure "Property value: median" of `render_seconds`, filter `order` = `first`, broken down by `tier`.
- **Upgrade interest:** Trends of `upgrade_clicked` broken down by `item`: which plan people try to buy while payments are still manual.
- **Templates:** Trends of `template_used` broken down by `template`: which festival or offer recipes are popular.

**Why the numbers are lower than reality.** Only visitors who accept analytics are counted, so "Visit" is a sample. The later steps (signup, first ad, paid) are sent by our server, but also only for people who accepted. Treat the funnel as percentages between steps, not as exact totals. For exact totals (sign-ups, ads, revenue) use `/admin` (it reads the database). A visitor is linked to their account only when they accepted analytics and signed in on the same browser; the funnel's first step therefore needs the same browser.

### Security (what protects what)

Reviewed in Prompt 46 (2026-12-24). Signed-in people can talk to the database directly through the Supabase API (the browser holds their session), so the database itself refuses everything the app doesn't do for them.

| Area                                       | How it is protected                                                                                                                                                                                                                                                                                                                                               | Checked by                                      |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Other teams' data                          | Row Level Security on all 28 tables; every link between rows must stay in the same workspace. A user of team B can't read, change, delete or join anything of team A.                                                                                                                                                                                             | `supabase/tests/security.test.sql` (40 checks)  |
| Started ads, versions, reports, file names | Only the server writes versions (`ad_variants`) and changes a started ad (users may only rename and share it; deleting goes through the app). Reports only through `file_ad_report()` (limits). Photo and logo file names must sit in the team's own folder (`workspaces/<id>/…`).                                                                                | same test file                                  |
| Secret keys                                | Only in server files (`import "server-only"`); browser code reads `publicEnv` only. The built browser files contain no secret.                                                                                                                                                                                                                                    | a scan of `.next/static` for every secret value |
| API routes                                 | Signed-in routes check the session and read through the user's own database client (RLS); uploads also check membership. Cron routes need `CRON_SECRET`, the worker `WORKER_SECRET`, fal webhooks a signed job token **and** fal's ED25519 signature (at most 5 minutes old); secrets are compared in constant time. Webhooks are idempotent (`finish_job` once). | unit tests                                      |
| Product import                             | `safeFetch()`: only public http(s) addresses, every redirect re-checked, time / size limits, private and cloud-metadata addresses refused.                                                                                                                                                                                                                        | `src/server/safe-fetch.test.ts`                 |
| Uploads                                    | Signed upload links last **5 minutes** and are only valid for the declared type and size (JPG / PNG / WebP, no SVG; limits in `uploadKinds`); the stored file is checked again before it is used.                                                                                                                                                                 | unit tests                                      |
| Rate limits                                | Every action that spends credits, calls the text model (including the content check of saved words) or reads a link starts with `slowDownFor()`.                                                                                                                                                                                                                  | unit tests                                      |
| Admin                                      | `/admin` pages and every admin action call `requireAdmin()` (verified email in `ADMIN_EMAILS`); anyone else gets a 404.                                                                                                                                                                                                                                           | unit tests                                      |
| Browser headers                            | `src/lib/security-headers.ts` (added in `next.config.ts`): Content-Security-Policy, HSTS (2 years), `X-Frame-Options: DENY`, `nosniff`, a strict referrer, unused features off, no `X-Powered-By`.                                                                                                                                                                | `src/lib/security-headers.test.ts`, Lighthouse  |

**Known limits (accepted for now):**

- **The CSP allows inline scripts** (`'unsafe-inline'`). Next.js needs them, and the stricter nonce version needs every page rendered per visit, which our cached pages (Cache Components) can't do. It still blocks scripts, frames and plugins from other sites, framing our pages, and the browser talking to any server not listed.
- **`npm audit` reports 6 "high" warnings, all from one library (`domutils`) inside the email tools** (React Email turns our own email designs into plain text). The flaw is slowness on very deeply nested HTML; our emails are our own fixed designs and user text in them is escaped, so it can't be triggered. npm's "fix" downgrades React Email and PostHog to older major versions, so it isn't applied. Check again when React Email updates (`npm audit`). The worker has none.
- **Finished files in R2 are public by address.** Addresses contain random ids (impossible to guess), and videos must load in ads, emails and share pages without signing in.

### Automated tests (unit, end-to-end, GitHub Actions)

Four kinds of tests check the app by themselves. GitHub runs **all of them on every push**
(`.github/workflows/ci.yml`); a red ✗ next to a commit on GitHub means something broke.

| Kind                          | Command               | What it checks                                                                        | Where it runs                                                        |
| ----------------------------- | --------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Unit tests (Vitest)           | `npm test`            | One piece at a time, with fakes for the database and providers (102 files, 735 tests) | Your computer + GitHub                                               |
| Render worker tests           | `npm run worker:test` | FFmpeg commands, captions, timelines                                                  | Your computer + GitHub                                               |
| Database tests (SQL)          | `npm run db:test`     | Postgres functions and security (credits, jobs, limits…), always rolled back          | Linked project (your computer) + a fresh local database on GitHub    |
| End-to-end tests (Playwright) | `npm run test:e2e`    | A real browser goes through the whole app with every provider **faked**               | Full flow: GitHub only (needs Docker). Home page: also your computer |

**Unit tests for the risky parts** (files next to the code):

- Credit estimation: `src/lib/credit-estimate.test.ts`, `src/server/credits.test.ts` (prices from the models table, reserve / commit / refund).
- Pricing config: `config/pricing.test.ts` (whole positive numbers, bigger plans and packs are better value, plans beat top-ups, ~10 / ~27 / ~60 standard ads per plan, trial = 3 Standard ads, tiers in order).
- Moderation (text model faked): `src/server/moderation.test.ts`, `src/lib/moderation.test.ts`, and the "checker is down" cases: `checkText` never says "allowed", the product form refuses with `moderationUnavailable` and saves nothing.
- Script length: `src/lib/script-timing.test.ts` (words, Hindi, voice speed can push a script over the limit, Hinglish timing).
- SSRF guard: `src/server/safe-fetch.test.ts` (user names in links, `LOCALHOST.`, `127.1`, octal / decimal / hex IPs, IPv4 inside IPv6, private IPv6, cloud metadata, `.local`, redirects, size and time limits) and `src/lib/network-address.test.ts`.
- Webhook idempotency: `src/server/jobs.test.ts` (same webhook twice = one finish; a failure twice = one refund), `src/app/api/webhooks/routes.test.ts` (a repeated webhook gets 200 and moves the ad once), `supabase/tests/jobs.test.sql` (the database side).

**End-to-end tests** (`e2e/`, see its README):

1. `landing.spec.ts`: the home page loads (title, main heading, sign-up button, product-link box, no browser errors).
2. `ad-flow.spec.ts`, one new test user from start to finish:
   - **Sign up with an email code**: the code is read from the local Supabase's mail catcher (Mailpit), then **onboarding** (3 steps). The workspace has exactly the free-trial credits.
   - **Import a product** from a fake shop page (name from the page, photo copied to storage, summary from the fake text model).
   - **Create an ad** with the wizard (script, presenter, voice, Generate). The price shown is the Standard price, and it is held at once.
   - **Webhooks mark it done**: the fake fal finishes every job and sends each signed webhook **twice** (like fal's retries). The app accepts both and finishes each job once. A stand-in render worker then uses the real database functions and the app's safety-check and callback routes.
   - **The ad appears in the library** as "Ready".
   - **Credits deducted correctly**: balance = before − price, one commit per job, no refunds.
   - **A failed job refunds credits**: the next B-roll job is told to fail. Exactly that job's credits come back (one refund row), the others are spent, and the library shows "Needs retry".

**How the providers are faked.** The app reads one test-only setting, `E2E_FAKE_SERVICES_URL`
(`src/lib/fake-services.ts`). When it is set, every outside call goes to `e2e/fake-services.ts`
instead: fal (queue, results, signed webhooks, the signing key), OpenRouter (fixed safe answers
per task), R2 (a small S3 stand-in), Resend (emails kept, never sent) and the shop page.

The code paths themselves don't change, so signatures, webhooks, credits and the SSRF checks are really tested. The setting only accepts an address on the same machine and is refused on Vercel. The full-flow tests skip themselves unless they see a local Supabase and the fake server, so they can never touch your real project or spend money.

**On GitHub** (Actions tab → "CI"), two jobs run side by side:

- "Lint, type-check and unit tests": format, lint, typecheck, `npm test`, worker typecheck + tests.
- "End-to-end tests": a fresh local Supabase with all migrations, the model catalog and the test presenter / voice (`npm run test:e2e:seed`), the database tests, `npm run build`, then Playwright.

When a run is red, open it and click the failed step. For end-to-end failures, download **playwright-report** at the bottom of the run page (screenshots, a video and a trace of the failed test). Open it with `npx playwright show-report <folder>`.

**On your computer:** `npm test`, `npm run worker:test` and `npm run db:test` as before. For the home-page browser test: `npm run build`, then in PowerShell `$env:E2E_BROWSER_CHANNEL="msedge"; npm run test:e2e` (uses the Edge already installed, no download). The 4 full-flow tests show as "skipped": they need Docker, which we don't run on this computer.

**Adding tests:** a new feature gets unit tests next to its code (`*.test.ts`, also in `config/`). A new step in the main journey gets a step in `e2e/ad-flow.spec.ts`. A new outside service needs a route in `e2e/fake-services.ts` and its calls must go through `throughFakeServices()` (or `providerFetch` / `r2.ts`, which already do).

### Beta program (feedback, changelog, invite codes, referrals)

Built in Prompt 48 to run a private beta. Launch tasks: `LAUNCH.md` (project root).

- **Send feedback** (account menu, every app page): a message (up to 2,000 characters) and an optional screenshot (JPG / PNG / WebP up to 5 MB, uploaded to `workspaces/<id>/feedback/…`). Saved in the `feedback` table with the page it came from and the browser, and emailed to `ADMIN_EMAIL` after the response. Read them at **`/admin/feedback`** (filters To read / Done / All; "Done" is logged). At most 10–40 an hour per person (`config/limits.ts` → `feedback`). Words: `config/beta.ts`.
- **Changelog** (`/changelog`, in the footer and the sitemap) and **"What's new"**: entries live in `config/changelog.ts` (newest first, `id` never changes). In the app a popup shows up to 3 entries the person hasn't seen; "Got it" saves the newest id on their profile (`profiles.whats_new_seen`), so it shows once per update on every device. New accounts don't get entries from before (or on) the day they joined. Account menu → "What's new" opens `/changelog`.
- **Invite codes:** make them at **`/admin/invites`** (code, bonus credits, how many teams can use it, optional last day, a note; turn a code off any time). Share `https://<site>/invite/<CODE>`: a signed-out visitor goes to sign-up and the code is added when onboarding finishes (sign-up shows "Invite code … will be added"); a signed-in person lands on **Billing → "Have an invite code?"** with the code filled in. One invite code per workspace. The Postgres function `redeem_invite_code()` adds the credits (locked code row, checks on / last day / uses / one per workspace, audit log).
- **Referrals** (`/app/referrals`, "Invite friends" in the menu): each workspace's link `https://<site>/r/<code>` (code made on first visit, `ensure_referral_code()`), Copy and WhatsApp buttons, counts (joined, waiting, credits earned; never who). A new person who signs up through it is recorded at onboarding (`record_referral()`: only when they got the free trial and aren't in the referrer's team). When the friend's first ad is ready (render callback), `reward_referral()` gives **200 bonus credits to both** (once; at most 25 rewards per workspace, after that only the friend gets theirs).
- **Bonus credits:** invite and referral credits are ledger rows of the new type `bonus` ("Bonus credits (invite or referral)" in the history, under "Bonus & corrections"). They never expire, and unlike admin bonuses they **keep the free trial's limits** (Standard only, watermarked) until the team buys credits, so free credits can't unlock HD / Premium. Amounts: `bonusCredits` in `config/pricing.ts`.
- **Analytics:** `invite_redeemed`, `referral_rewarded`, `feedback_sent` (see the event table).
- **Database** (`…081917_bonus_credit_type.sql`, `…081934_beta_program.sql`): tables `feedback`, `invite_codes`, `invite_redemptions`, `referral_codes`, `referrals` (all server only: users have no access at all), the functions above (service role only), `expire_credits()` and the monthly summary count `bonus` rows. Tests: `supabase/tests/beta.test.sql` (37 checks) + rows in `security.test.sql`.

### Your data: download and delete (`/app/settings`)

Built on 2026-12-24 (top-10 item 6, DPDP Rules: people can ask for a copy and for erasure).

- **Download my data** (Settings → "Your data"): `GET /api/account/export` streams a ZIP while it downloads: `ads/<ad>/…mp4` (named like the A/B pack), `products/<product>/photo-N.*`, `brand-kits/<kit>/logo*.*`, `images/…`, and **`account.json`** at the end (profile, declarations, email choices, feedback, and per workspace: brand kits, products, ads with their scripts and versions, images, credit history, payments, plans). A file that can't be read is replaced by a short note and listed in `filesNotRead`. Only the person's own workspaces; never our costs, provider data or other people's emails. At most 3–10 an hour per person (`config/limits.ts` → `export`).
- **Delete account** (Settings → "Your data"): a dialog says what goes, the person types their email, then it happens at once. `delete_account()` refuses while an ad or image is being made, and when the person owns a team that has other members. Workspaces where they are the only member are **deleted** (ads, products, kits, images, jobs, credits; then the R2 folder `workspaces/<id>/`). A workspace that has **payment records is closed instead** (`workspaces.closed_at`): its content and members go, job inputs are wiped, any plan is cancelled, but `payments` and `subscriptions` stay (Indian tax law). Then the Supabase sign-in is deleted and the person lands on `/account-deleted` (not indexed). Unused credits are lost (the Refund Policy says so). The free-trial claim (a one-way hash) stays, so a new account with the same email gets no new trial. An `account.deleted` row in the audit log keeps only counts.
- **Admins** (`/admin/users` → a person → "Delete account", type their email): the same deletion, for requests that arrive by email; the audit row names the admin. Admins can't be deleted, and can't delete themselves from Settings (take them out of `ADMIN_EMAILS` first).
- **By hand after a deletion on request:** delete the person in PostHog (People → search the user id → Delete). Sentry holds no user data; Resend's send logs expire on their own.
- **Database** (`…153230_account_deletion.sql`): `workspaces.closed_at`, function `delete_account(p_user_id, p_actor)` (service role only). Tests: `supabase/tests/account_deletion.test.sql` (19 checks), unit tests in `src/lib/account-export.test.ts`, `src/server/account-deletion.test.ts`, the Settings and admin action tests, `src/lib/r2.test.ts`; end-to-end `e2e/account.spec.ts`.

### Admin panel (`/admin`)

Only people signed in with an email in **`ADMIN_EMAILS`** (comma-separated; empty = `ADMIN_EMAIL`) can open it; everyone else gets "page not found". Every page calls `requireAdmin()` and so does every action. A menu on top links the sections (`adminNav` in `config/admin.ts`).

- **Overview** `/admin`: signups, active workspaces (made a job in 7 / 30 days, how many pay), ads made (today / 7 / 30 days), job failure rate, **revenue** (succeeded payments), **provider cost** (sum of `jobs.cost_usd`) both in ₹, **gross margin %** = (revenue − cost) / revenue, reports and stuck jobs waiting for you, **failure rate per model** (links to its failed jobs), and three simple charts (signups, ads, revenue vs cost per day; hover for numbers, "Show as table" for the figures). USD is converted at `adminConfig.usdToInr` (88) in `config/admin.ts` — change it there. Days are India days.
- **Our cost per job:** fal never sends its price, so every job now saves `cost_estimate_usd` when it is made (the model's `cost_usd_per_unit` × how much it uses: seconds, characters, images). When it succeeds, `cost_usd` = the provider's price if it gave one (Prodia), else the estimate. Failed jobs cost 0. Jobs made before 19 Dec 2026 have no estimate.
- **Users** `/admin/users`: search people (email, name, id) and workspaces; a person shows their workspaces with balances, last sign-in and **Suspend** (reason + note) / **Lift the suspension**; a workspace shows balance, plan, members, its jobs, the **full credit history** (paged) and the billing forms: **record a plan payment** (sets the plan by hand; amount 0 for a free plan), **top-up**, **bonus credits / correction** (± credits with a note the customer sees), **cancel**.
- **Suspending** blocks the person's sign-in (Supabase ban) and sends any open session to `/account-suspended` (every app page and action goes through `requireOnboardedUser()`). Admins can't be suspended; you can't suspend yourself. Their workspace's other members keep working.
- **Jobs** `/admin/jobs`: every job, newest first; filters **Failed / Stuck / Running / Done**, kind, model, workspace. A job shows its input and output JSON, error, provider request id, credits and cost, and the fixes: **Ask the provider again** and **Stop and refund** (unfinished jobs), **Retry the ad** (failed ad jobs: same as the customer's Retry, holds the credits again), **Refund its credits** (a finished job whose result was bad: once per job, with a note; database function `admin_refund_job`). Studio jobs can't be retried here (they were refunded; the customer makes them again).
- **Models** `/admin/models`: switch a model on / off, change its credits, our cost per unit, order and badge; pick each ad tier's presenter, voice and B-roll models and clip count / length. Warns when a price differs from `config/pricing.ts` (the pricing pages). A model a tier uses can't be switched off. `npm run db:seed-models` now **stops** when the database differs from its file (prints the differences): copy the change into `scripts/seed-models.ts`, or run it with `-- --overwrite`.
- **Contact messages** `/admin/messages`: what visitors sent with the `/contact` form (name, email, brand, topic, message), **To answer / Done / All**, newest first; click the email to reply, **Done** when answered (logged as `admin.contact_message_updated`). Each one was also emailed to `ADMIN_EMAIL`.
- **Reports** `/admin/reports`: "Report this ad" reports (to review first), with **I'm on it / Resolve / Dismiss** (a note is needed to close) and **Turn the link off**; tab **Blocked content** = every text or picture our safety checks stopped.
- **Audit log** `/admin/audit`: every admin action (`admin.*`, with the admin, the workspace and before / after values), blocked content, credit changes and payments. Filters by kind, workspace and person. Rows can't be changed or deleted.

### Emails (Resend + React Email)

Six branded emails, dark like the app (near-black, violet → cyan button, brand mark), made with React Email (`src/emails/`) and sent through Resend:

| Email                                                                                           | When                                                         | To               | Can be switched off? |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ---------------- | -------------------- |
| **Welcome** (with the 3 free ads, 600 credits, 14 days — or without, if the trial wasn't given) | After onboarding                                             | The new person   | No (account)         |
| **Your ad is ready** (poster + "Watch and download")                                            | When every version of an ad has finished                     | Who made the ad  | Ad updates           |
| **Part of your ad didn't work** ("X credits refunded" when credits came back)                   | When the ad has ended and a version failed                   | Who made the ad  | Ad updates           |
| **You're running low on credits**                                                               | When a job takes the balance under 200 (at most once a week) | Workspace owners | Low credits          |
| **Your plan is active** (credits added, paid until, amount, reference)                          | When a plan payment is recorded (any payment provider)       | Workspace owners | No (account)         |
| **Your month in ads** (ads, images, credits used, balance, next expiry)                         | 1st of the month (9 am India)                                | Workspace owners | Monthly summary      |

- **Queue-safe sending** (`src/server/email-queue.ts`): `queueEmail()` saves the email as a row in `email_outbox` and returns — it **never throws**, so an email problem can't break onboarding, a webhook, a payment or a job. The row's `dedupe_key` is unique (e.g. `welcome:<user>`, `plan-activated:<payment>`), so a webhook or cron that runs twice queues it once. Right after the response (Next.js `after()`), `deliverEmail()` claims the row (`claim_email`: one sender at a time), renders the template, sends it with Resend (`Idempotency-Key` = the row id, so even a retry after a lost answer sends once) and saves how it went (`finish_email`). Failures are retried by the crons after 10 min × tries (at most 5 tries, within 3 days). Without `RESEND_API_KEY` emails are marked **skipped** (local development).
- **Crons:** `/api/cron/emails` daily (03:30 UTC): on days 1–3 of the month it queues last month's summaries (idempotent), then sends up to 200 waiting emails (about 8 a second; Resend allows 10). `/api/cron/sync-jobs` (every 5 minutes) also sends up to 20.
- **Ad emails fire once per result:** the key is made from which versions are ready / failed and how many jobs the ad has, so repeated webhooks and caption re-renders send nothing new, while new variations or a retry that fails again do. The refund figure is the refunds of the steps that are failed right now. (A failed _render_ has no refund — the email then only says "press Retry".)
- **Email preferences** (`/app/settings` → Email preferences, table `email_preferences`, RLS: own row only): Ad updates, Low credits, Monthly summary — all on by default. Account emails (sign-in codes, welcome, plan / payment) always arrive.
- **Unsubscribe:** every email that can be switched off has an "Unsubscribe" link (signed with `WEBHOOK_SECRET`, works without signing in) → `/email/unsubscribe` (a page with a button, so email-app link scanners can't unsubscribe people) and `List-Unsubscribe` + `List-Unsubscribe-Post` headers (Gmail / Yahoo one-click → `POST /api/email/unsubscribe`).
- **Admin preview** `/admin/emails` (`ADMIN_EMAIL` only): every template with sample data, its plain-text version, **Send me a test**, and the latest 20 emails with status, tries and errors.
- **Where to change things:** words and look → `src/emails/*.tsx` (colours in `src/emails/theme.ts`, copied from `globals.css`); switches and sending rules → `config/emails.ts` (a new switch also needs a database column); when an email fires → `src/server/notifications.ts`.

### Jobs: running AI work and getting the results back

A **job** is one request to an AI provider (a presenter clip, a voice-over, a B-roll clip, an image). Code: `src/server/jobs.ts` (server-only), the routes under `src/app/api/`, and two Postgres functions (`start_job`, `finish_job`, migration `20261217170000_job_system.sql`).

1. **Start — `createJob({ workspaceId, kind, modelId, input, credits?, adVariantId? })`**, used by the Generate API (next prompts):
   moderation check (`src/server/moderation.ts`, a stub that allows everything for now) → job row → **reserve credits** (default: the model's `credits`; `credits: 0` for parts already paid for) → **submit** to fal / Prodia with the webhook URL `{APP_URL}/api/webhooks/{provider}?job={id}&token={signed}` → save the provider's request id (status `running`) → return the job id at once. If the provider refuses, the job is marked failed and **the credits are refunded straight away**. Errors: `JobError` (`BLOCKED`, `MODEL_NOT_FOUND`, `MODEL_NOT_USABLE`, `SUBMIT_FAILED`) or `CreditError` (not enough credits, trial limits).
2. **Finish — webhooks.** `POST /api/webhooks/fal` checks two things: our **token** (an HMAC of the job id with `WEBHOOK_SECRET`, so only jobs we created are accepted) and **fal's ED25519 signature**. On success it copies every output file to R2 (`workspaces/{id}/jobs/{jobId}/output-1.mp4`, labelled AI-generated) and saves them in `jobs.output` as `{ files: [{ key, url, contentType, size }], result }`; then `finish_job` marks the job succeeded and **commits** the credits. On failure it asks fal for the final state, marks the job failed and **refunds**.
   - **Prodia can't send webhooks** (checked in its docs). `POST /api/webhooks/prodia` (same token) asks Prodia itself and finishes the job; the cron below does this for every Prodia job.
3. **Exactly once.** `finish_job` locks the job and changes status + credits together in one transaction. A webhook sent twice, or a webhook and the cron at the same moment: the second one changes nothing (no double charge or refund). Output files have fixed names, so a repeat overwrites rather than duplicates.
4. **Safety net — `GET /api/cron/sync-jobs`** (every 5 minutes, with `Authorization: Bearer <CRON_SECRET>`). It checks every unfinished Prodia job and every job waiting longer than 15 minutes (lost webhook) with the provider and finishes it. A job that never reached the provider is failed + refunded after 15 minutes; one still running after 2 hours is stopped + refunded. **Who calls it:** Vercel's free Hobby plan only allows daily crons (a 5-minute schedule makes the deploy fail), so `vercel.json` runs it once a day as a backup and the **render worker calls it every 5 minutes** (`worker/src/sync-jobs.ts`, when the worker has `CRON_SECRET`). On Pro, set the schedule to `*/5 * * * *` and drop the worker's `CRON_SECRET`.
5. **In two parts for ads — `prepareJob()` + `submitJob(jobId, inputPatch)`.** `createJob()` is both at once. The ad orchestrator prepares every step of an ad first (job row with `waiting = true`, credits held), then sends each one when it can: a presenter clip waits for its voice-over, and `submitJob` adds the audio's address to its input. Sending is claimed in the database, so it happens once even if two webhooks arrive together. `failJob(jobId, reason)` ends a job that won't run (refund). Jobs that wait are left alone by the cron (the orchestrator sends or cancels them).
6. **Live status in the browser — `useJobStatus(jobId)`** (`src/lib/use-job-status.ts`): reads the job, then follows every change through Supabase Realtime (members of the workspace only; our cost column is never sent). Returns `{ job, isDone, error }`; `job.status` is `queued` → `running` → `succeeded` / `failed`, `job.output.files` has the R2 links.

### File storage and uploads (Cloudflare R2)

Every file lives in one R2 bucket (setup: section 4 → "File storage setup"). Code: `src/lib/r2.ts` (server-only, AWS S3 SDK) and `src/lib/uploads.ts` (rules shared by browser and server).

- **Folders:** `workspaces/{id}/products/` (product photos), `workspaces/{id}/logos/`, `workspaces/{id}/renders/{variantId}/` (finished ads), `presenters/`, `voices/samples/`. Browser uploads get a random name (`<uuid>.png`); the user's file name is never used. The database stores the **key** (path), and `getPublicUrl(key)` turns it into a link.
- **`r2.ts`:** `uploadBuffer(key, bytes, …)`, `uploadFromUrl(providerUrl, key, …)` (streams a provider file into R2 in 5 MB parts, never all in memory; stops past a size limit), `getSignedUploadUrl(…)` (a 5-minute link the browser can PUT one file to), `getPublicUrl(key)`, `getObjectInfo(key)` (size + type, or null), `deleteObject(key)`. Writes take `aiGenerated`: AI outputs get the metadata `ai-generated: true` (CLAUDE.md rule 5).
- **Upload limits** (`uploadKinds` in `uploads.ts`): product photos JPG / PNG / WebP up to 10 MB; logos JPG / PNG / WebP up to 2 MB (no SVG: it can hide scripts and the video renderer needs a normal image).
- **How a browser upload works (3 steps):**
  1. The `<Uploader>` asks `POST /api/uploads` (`{ workspaceId, kind, contentType, size }`). The route checks you're signed in (401), a member of that workspace (403) and that the type and size are allowed (400), then returns a signed link.
  2. The browser sends the file **straight to R2** (it never passes through our server), with a progress bar. The link only accepts exactly that type and size.
  3. `onUploaded` runs — usually a server action that checks the key belongs to the workspace, reads the stored file's real size and type (deleting it if it breaks the rules), then saves the key. Example: `saveKitLogo` in `src/app/(dashboard)/app/brand-kit/actions.ts`.
- **`<Uploader>`** (`src/components/dashboard/uploader.tsx`): drag-and-drop or tap to choose (keyboard works too), checks the file first, shows a preview, progress, "Saving…", and clear errors with Retry / Remove. Props: `workspaceId`, `kind`, `multiple`, `onUploaded`, `onRemoved` (an uploaded file was taken off the list), `currentUrl`, `title`.
- **Brand kit → Logos:** the first real use. Each kit has two logos (for light and for dark backgrounds); an upload saves straight onto the kit and deletes the previous file of that slot. See "Brand kit" below.

### Brand kit (`/app/brand-kit`)

One brand kit = how a brand looks and sounds in its ads. Agencies keep one kit per client brand (up to `MAX_BRAND_KITS` = 25 per workspace); one kit is the **default** (star), which new ads use unless another is picked.

- **Kit switcher:** chips at the top (main colour dot, name, star for the default) link to `/app/brand-kit?kit=<id>` (`brandKitHref()` in `config/app.ts`). **New brand kit** makes a kit with the default settings and opens it (the first kit is named after the workspace and becomes the default). **Make default** and **Delete** (with a confirm dialog; deleting the default hands it to the oldest other kit) sit above the editor.
- **Logos:** two uploaders, "for light backgrounds" (`logo_key`) and "for dark backgrounds" (`logo_dark_key`). They save as soon as the upload finishes; **Remove this logo** clears one.
- **Brand colours:** main, second and accent, each with a colour picker and a `#RRGGBB` box. **Palette from the logo:** after an upload, the browser reads the logo (`paletteFromImage()` in `src/lib/palette.ts`: shrinks it to 96 px on a canvas, skips transparent and white pixels, groups similar colours, colourful ones before greys). If the colours were still the defaults they are filled in automatically (toast with **Undo**); otherwise the swatches appear under "Colours from your logo": tap one to use it as main / second / accent, or **Use these colours**. This needs the R2 CORS policy (GET) from the storage setup.
- **Caption font:** 8 curated Google Fonts in `config/brand-kit.ts` (`captionFonts`), each shown in its own font; "Hindi too" marks the ones with Devanagari letters (Poppins, Baloo 2, Mukta, Hind, Rozha One). The preview loads them with `next/font` (`src/components/brand-kit/caption-fonts.ts`, only on this page).
- **Call to action:** Shop now, Order on WhatsApp, Buy now, Order now, Get yours today, or **Custom…** (max 30 characters).
- **End-card style:** Minimal dark, Clean light, Bold colour, Gradient. The colours and which logo to use come from `endCardLook()` in `src/lib/brand-kit.ts` (text and button always readable; the logo for dark backgrounds on dark cards). The render worker uses the same function, so the end card looks the same in the video.
- **Website and Instagram:** optional; `glowlabs.in` is saved as `https://glowlabs.in`, `@glow.labs` or an instagram.com link as `glow.labs`.
- **Tone of voice:** Fun, Premium, Desi, Professional (for scripts and captions later; it also changes the preview caption).
- **Live preview:** two phone mockups that change as you type: a **caption** over a sample frame (chosen font, the highlighted word in the accent colour) and the **end card** (style, logo, CTA button, website, @handle). On phones the preview sits on top; on computers it is a sticky column on the right.
- **Saving:** everything except logos saves with **Save changes** (sticky bar, says when there are unsaved changes; the browser warns before leaving with unsaved changes). The form and the server check the same rules (`src/lib/validation/brand-kit.ts`); the database checks them again (colours, CTA length, tones, end-card styles, handle, website).
- **Code:** page `src/app/(dashboard)/app/brand-kit/page.tsx`, actions in `actions.ts` next to it (`createBrandKit`, `saveBrandKit`, `saveKitLogo`, `removeKitLogo`, `setDefaultBrandKit`, `deleteBrandKit`; each checks the kit is in the current workspace), data from `listBrandKits()` (`src/server/dashboard.ts`), database migration `20261218051455_brand_kit_editor.sql` (new columns + `set_default_brand_kit()`).

### Products and product import (`/app/products`)

A product is what an ad is about: name, brand, price, description, photos, and the notes ad scripts are written from (key benefits, target customer, pain points).

- **List** (`/app/products`): cards with the main photo, name, brand · price and how many benefits; each opens the product. **Add product** (top right, or in the empty state) opens a dialog with two tabs.
- **Paste link** → `importProduct(url)` (server action, `src/app/(dashboard)/app/products/actions.ts`):
  1. **Reads the page safely** with `safeFetch()` (`src/server/safe-fetch.ts`): only `http://` / `https://`, no `user:password@`; never this machine or a private / internal network (localhost, 10.x, 192.168.x, 169.254.169.254 cloud metadata, IPv6 local…). The check runs on the address the connection really uses (a custom DNS lookup), so a domain pointing to 127.0.0.1, or changing its answer between check and use, is still blocked. 5-second limit, 3 MB limit (also after unzipping), max 3 redirects (each checked again). Our requests say who we are (`<brand>-ProductImport/1.0`).
  2. **At the same time** asks Shopify for `<product page>.json` (works on custom domains, e.g. `glowlabs.in/products/serum.json`).
  3. **Extracts** (`src/lib/product-extract.ts`) title, description, price, currency, photos and brand from, best first: Shopify JSON → JSON-LD `Product` (WooCommerce, Flipkart and most shops) → Amazon's own markup (title, brand, bullet points, large photos; price only from the main price block) → OpenGraph / `product:price` tags → `<title>`.
  4. **Writes the notes** with the text model: `summariseProduct()` → up to 5 benefits, target customer, up to 5 pain points.
  5. **Copies up to 8 photos to R2** (`copyImagesToR2()` in `src/server/product-import.ts`): downloaded with the same safe fetch (10 s, 10 MB each), the real type is read from the bytes (JPG / PNG / WebP only; SVG, GIF, HTML refused), tiny files (icons, tracking pixels) skipped, saved as `workspaces/<id>/products/<uuid>.<ext>`.
  6. Saves the product and its photos (`source: scraped`) and opens the product.
     Steps 4 and 5 run together and are optional: if the text model or R2 fails, the product is still saved (add benefits / photos yourself).
- **When a link can't be read** (shop blocks automatic readers, error page, too slow, a "prove you're human" page with only a `<title>`), the dialog switches to **Upload manually** with a short reason, the link and whatever was found already filled in.
- **Upload manually** → `createProduct()`: name, brand, price + currency, product page, description, and photos via the `<Uploader>` (each photo is checked again on the server: this workspace's, really stored, right type and size).
- **Product page** (`/app/products/<id>`, `productHref(id)`): the editable card.
  - **Photos:** tick **Use** on the ones to keep, move them earlier / later (the first ticked one is the **Main photo**), **Add photos** (saved at once). On **Save changes**, unticked photos are deleted (database + R2) through `save_product_images()`.
  - **Details:** name, brand, price + currency (any 3-letter code an import found is kept), product page.
  - **Key benefits** and **Pain points:** up to 5 short lines each; **Target customer:** one sentence; **Description**.
  - Sticky **Save changes** bar (warns before leaving with unsaved changes) and **Delete** (with a confirm dialog; deletes the photos' files too).
- **Limits** (`config/products.ts`, the database checks the same): name 200, brand 120, description 5,000 characters, 5 benefits / pain points of 150 characters, 12 photos per product, 8 copied per import, **30 link imports per workspace per hour** (each one reads a page and calls the text model; counted from the products table), plus the import rate limit per user and IP (see "Abuse protection").
- **Database:** migration `20261218065422_product_import.sql`: `products.brand`, `benefits`, `target_customer`, `pain_points`, currency = any 3-letter code, size checks; `product_images.source_url` (where a scraped photo came from); `save_product_images(product, photo ids in order)` keeps those photos in that order and returns the removed files' keys.
- **Code:** pages `src/app/(dashboard)/app/products/page.tsx` and `[productId]/page.tsx`, actions `importProduct`, `createProduct`, `saveProduct`, `addProductPhoto`, `deleteProduct`, components in `src/components/products/`, data from `listProducts()` / `getProduct()` (`src/server/dashboard.ts`).

### Voices and text-to-speech

- **Model:** MiniMax Speech 2.8 Turbo on fal (`fal-ai/minimax/speech-2.8-turbo`, **$0.06 per 1,000 characters**, up to 5,000 characters per request; the models row `minimax-speech-2.8-turbo`). Checked on its API page on 2026-12-18: input `prompt`, `voice_setting` (`voice_id`, `speed` 0.5–2, `english_normalization`), `language_boost`, `output_format: "url"`; output `audio.url` + `duration_ms`. **It returns no word timestamps.**
- **The voices** (`scripts/voice-catalog.ts`, 15 rows). MiniMax's system voice list (platform.minimax.io → System voice ID) has many English voices but **doesn't label accents**, and only **3 Hindi voices** (2 women, 1 man). So:
  - **English, American accent:** Upbeat Woman, Calm Woman, Radiant Girl, Trustworthy Man, Magnetic-voiced Man, Jovial Man (`English_…` voices, `language_boost` English).
  - **English, Indian accent:** the 3 Hindi voices (News Anchor, Tranquil Woman, Trustworthy Advisor) reading English (`language_boost` English).
  - **Hindi:** the same 3 voices reading Devanagari (`language_boost` Hindi).
  - **Hinglish:** the same 3 voices reading Roman-script Hinglish (`language_boost` auto).
  - Whether the Indian-English and Hinglish versions sound right is a guess until someone listens: new voices start **hidden**.
- **Seeder** (`npm run voices:seed`, `scripts/seed-voices.ts`): for each voice, says a short sample line in its language ("Hi there! This is how your ad could sound with my voice…" / Hindi / Hinglish versions), saves `voices/samples/<voice id>-<language>-<id>.mp3` to R2 (marked AI) and the row to `voices` (language, gender, accent, style, model, voice id, language boost, sample text). Shows the plan and cost first (≈ **$0.15** for all 15, price read from the models table) and asks for `yes`. Options: `--dry-run`, `--only=<voice id,…>`, `--force`, `--yes`, `--publish`, `--unpublish`. Run `npm run db:seed-models` before it (it needs the models row).
- **`synthesize(text, voice, { storageKey, speed })`** (`src/server/tts.ts`, server-only) → `{ key, url, durationMs, words, characters }`: the MP3 is copied to R2 at `storageKey`; `words` (start / end of each word) is `null` because MiniMax doesn't give them (captions will need another source later). `voice` = `{ endpoint, voiceId, languageBoost }`; speed is kept between 0.9 and 1.15. It waits a few seconds for the answer (`runFal()` in `src/lib/providers/fal.ts`, fal's `subscribe`), so it's for server code that may wait (the seeder, the render pipeline later), not for a user click that should cost credits (that goes through `createJob()`).
- **Voice picker** (`src/components/voices/voice-picker.tsx`), shown under **Your script** on `/app/create`:
  - Filters: language (starts on the script's language) and voice (female / male).
  - Each voice: name, accent · style · gender, ▶ to play its sample (one at a time), pick with the round button.
  - **Speed** slider 0.9×–1.15× (steps of 0.05): the sample plays at that speed right away (pitch kept), and the script's time estimates (hook seconds, the bar at the bottom) change with it, since a faster voice finishes sooner.
  - Not saved yet: the choice will be saved with the ad in the ad studio.
- **Database:** migration `20261218104157_voice_library.sql`: `voices.model_id` (must be a voice model), `style` (warm, energetic, calm, professional, fun), `language_boost` (English / Hindi / auto), `sample_text`; a voice is now unique per **provider + voice id + language** (one MiniMax voice can speak 3 languages). Tests: `supabase/tests/voices.test.sql` (10).

### AI presenter library (`/app/presenters`)

Presenters are **invented AI people** (CLAUDE.md rule 5): never a real person, never made to look like one.

- **The roster** (`scripts/presenter-roster.ts`): 40 people, 26 Indian (North, South, East, West and Northeast India) and 14 global (East / Southeast Asian, Black, White European, Latin American, Middle Eastern, mixed-race); 20 women, 20 men; ages 22–54; 6 settings (selfie, studio, kitchen, gym, office, outdoor) with 6–7 each; each with 2 vibes and their own skin, hair and clothes. Common first names only.
- **Tags** (`config/presenters.ts`, the database checks the same values): gender, age range (20s / 30s / 40s / 50s), region (Indian / Global), ethnicity (text), setting, vibe (friendly, energetic, calm, premium, professional, fun, sporty, homely), and ad languages (Indian presenters: English, Hindi, Hinglish; global ones: English).
- **Generator** (`npm run presenters:generate`, `scripts/generate-presenters.ts`):
  - **Portrait:** Seedream 4.5 on fal (`fal-ai/bytedance/seedream/v4.5/text-to-image`, **$0.04 per image**, 9:16 preset `portrait_16_9`). The prompt asks for a photorealistic head-and-shoulders photo of "a fictional, invented person who does not exist", looking into the camera, mouth closed, natural light, face uncovered, one person, and says it **must NOT resemble any celebrity, actor, influencer, model, athlete, politician or other real or famous person**. The prompt is saved with the presenter (`generation_prompt`, not readable by users) as a record of how the face was made.
  - **Idle preview clip (optional, `--videos`):** LTX Video 0.9.8 13B distilled on fal (`fal-ai/ltxv-13b-098-distilled/image-to-video`, **$0.02 per second**): 97 frames at 24 fps ≈ 4 s, 480p, 9:16, from the portrait; the person breathes and blinks, mouth closed, camera still. ≈ $0.08 per clip.
  - **Cost first:** it prints what it will make and the estimated total (40 portraits $1.60; with clips **$4.83**), then asks you to type `yes`. `--dry-run` shows the plan and every prompt for free (no keys needed).
  - **Files:** `presenters/<slug>/portrait-<id>.png` and `presenters/<slug>/idle-<id>.mp4` in R2, marked AI-generated. 4 at a time; a failed one doesn't stop the others; run again to retry (finished ones are skipped).
  - **Hidden until checked:** new presenters are saved with `enabled = false`. Look at every face (Supabase → Table Editor → `presenters` → open the image key under your R2 public address, or R2 → `presenters/`), remake bad ones with `--only=<slug> --force` (the old files are deleted), then `--publish` shows them to users (`--only=<slug> --unpublish` hides one again).
  - Options: `--dry-run`, `--videos`, `--only=meera,arjun`, `--force`, `--yes`, `--publish`, `--unpublish`.
- **The page** (`/app/presenters`): a grid of 9:16 cards (portrait, **AI** label, name, ethnicity · age · setting, languages).
  - **Filters:** gender, age, region, setting, language, and **Favourites**; the count updates as you filter ("12 of 40 presenters"), **Clear filters** resets.
  - **Preview:** on a computer, hovering a card plays its idle clip (muted, loops, loaded only then); on phones or with the keyboard, the ▶ button plays / stops it. Reduced-motion users never get it automatically. Presenters without a clip just show the portrait.
  - **Favourites:** ♥ on a card, saved for **you** (other team members have their own), shown at once and saved in the background (`setPresenterFavorite` in `src/app/(dashboard)/app/presenters/actions.ts`).
- **Database:** migration `20261218091327_presenter_library.sql`: presenter tag columns + checks, `generation_prompt` (hidden from users by column grants), table `presenter_favorites` (user + presenter; each user reads / adds / removes only their own, only for visible presenters). Tests: `supabase/tests/presenters.test.sql` (18).
- **Code:** `src/components/presenters/` (`PresenterBrowser`, `PresenterCard`), `src/lib/presenter-filters.ts`, `src/lib/presenter-generation.ts`, `listPresenters()` / `listFavoritePresenterIds()` in `src/server/dashboard.ts`.

### Script engine (`src/server/scripts.ts`)

An ad script has **5 hooks** (the first 3–5 seconds; each one is a possible A/B variation), **one shared body** that works after any of them, and a **CTA** (call to action) before the end card. Everything is written to be spoken by the AI presenter.

- **Hook library** (`config/hooks.ts`): 8 styles, each with a description and an example for the user and rules for the writer: Problem → solution, Unboxing, Friend's recommendation (testimonial style, but no personal results, reviews or "I used it for 30 days"), 3 reasons, Offer & urgency (only a real offer the user typed; never invented discounts, deadlines or stock), Before / after (routine, effort, look-and-feel only; no medical or body results), POV, Festival offer (Diwali, Holi, wedding season… from `config/templates.ts`). (The request said `src/config/hooks.ts`; it is in the root `config/` folder with all other config.)
- **`generateScripts(request)`** (`src/server/scripts.ts`, server-only) → `{ hooks: [{ style, text }], body, cta, timings, moderation, regenerated }`.
  - Input: product (name, brand, price, description, benefits, target customer, pain points), brand kit (name, CTA text, website, Instagram), `language` `en` / `hi` / `hinglish`, `tone` (the brand-kit tones), `duration` 15 / 20 / 30, `hookStyles`, `count` (default 5), optional `offer` and `festival`.
  - The 5 hooks take the chosen styles in turn (3 styles → 1, 2, 3, 1, 2).
  - **Languages:** Hindi in Devanagari (हिन्दी), Hinglish in Roman letters only ("Yeh serum toh ekdum game changer hai"), English in simple Indian English.
  - **Fits the length:** the writer gets word targets from the ad length and the language's speaking speed (`wordBudget()`).
  - **Rules in every prompt (CLAUDE.md rule 6):** only facts from the product; no fake testimonials or reviews, no medical claims, no income claims, no real people or other brands. Product text is sent as JSON data, so "ignore your rules" in a product description doesn't work.
  - **Moderation:** the whole script (all hooks + body + CTA) goes through `moderateText()`. If anything is flagged, it is written **once more** with the problems pointed out. If the rewrite is still flagged, the script is returned with the reasons, and the editor shows them in a yellow box. A model answer with the wrong number of hooks is retried (up to 3 tries, like all `askJson` calls).
- **`regenerateHook(request, slot)`** → one new hook in the slot's style that leads into the current body and differs from the other hooks; moderated the same way.
- **Speaking time** (`src/lib/script-timing.ts`, also used live in the browser): words ÷ speaking speed (English 2.5, Hindi 2.3, Hinglish 2.4 words per second, set in `config/scripts.ts`) + 0.2 s per sentence; numbers count as the words they're said with ("₹599" ≈ 3 words). Warnings: the hook takes over 5 s, or the script is longer than the ad. These speeds are estimates: tune them once real voices are tested.
- **In the app:** step 2 of the create-ad wizard (below): settings (language, tone, ad length, hook styles with examples, offer / festival field when a style uses one) → **Write scripts** → the editor (`src/components/scripts/script-editor.tsx`): 5 hook cards (tick 1–5: the first is the main ad, the others hook variations; **Make main**, **New hook**, edit the text), the body, the CTA, live character counts and seconds, a sticky bar with the main hook's total vs the ad length (yellow + warnings when too long), **Copy script**. The script is saved with the draft.
- **Server actions** (`src/app/(dashboard)/app/create/actions.ts`): `writeScripts(settings)` and `writeNewHook(settings + hook)`. They load the product and brand kit from **your** workspace (never trust the browser's copy), check the settings with `src/lib/validation/script.ts`, and turn errors into plain words (missing API key, busy model).
- **Cost:** about 3 text-model calls per "Write scripts" (script + moderation; 2 more if a rewrite is needed): a tiny fraction of a cent. No credits are charged for scripts for now.

### Create-ad wizard (`/app/create`) and ad status (`/app/ads/<id>`)

A 7-step wizard (`src/components/create/`) with a gradient progress bar (step buttons open once the steps before them are done), steps that slide in (only a fade for "reduce motion"), a sticky **Back / Next** bar above the phone tab bar, and focus moved to each step's heading for keyboards and screen readers.

1. **Product:** pick one of your products (photo cards), or **Paste link or add** (the same import as `/app/products`; the new product is picked at once). A link from the home page box (`?url=`) is offered for import; `?product=<id>` (the product page's **Create an ad** button) preselects it.
2. **Script:** the script engine above; choose how many hook variations (1–5).
3. **Presenter:** 3 **Recommended for you** (`recommendPresenters()`: the product's category is guessed from its name, brand and benefits, e.g. "serum" → beauty → selfie / studio presenters with a premium or friendly vibe; only presenters who suit the ad's language; women and men mixed), then the whole library with its filters (language preset). Click a card to choose it.
4. **Voice & language:** English / Hindi / Hinglish, the voice picker showing only that language's voices, speed 0.9–1.15×. Changing the language here asks you to rewrite the script, and warns when the chosen presenter doesn't speak it.
5. **Style:** tier cards (Standard / HD / Premium with the presenter model's badge and description, credits per ad and per extra hook from the models table, a muted example video with a pause button; trial workspaces see HD / Premium locked), B-roll on / off, end card on / off, music mood (upbeat, calm, festive, none), 5 caption styles with little previews (bold pop, minimal, karaoke highlight, boxed, emoji), brand kit. Choices live in `config/ad-style.ts`.
6. **Formats:** 9:16 (default), 4:5, 1:1 — at least one; extra shapes cost no credits.
7. **Review:** every choice with an **Edit** button, the live price from `estimateCredits()` (one line per kind of work), your balance and the balance after, and **Generate · N credits**. With only free-trial credits the ad is forced to Standard and a "Watermarked trial" note shows. Too few credits → a warning with a link to Billing, and Generate is off.

**Drafts:** every change is saved about a second later (`saveDraft`, one save at a time; "Saving… / Draft saved" next to the step count), as an `ad_projects` row with status `draft` and the choices in its `settings` column (shape: `src/lib/ad-draft.ts`; a damaged or old draft still opens with defaults). The address becomes `/app/create?draft=<id>`, so a reload or a bookmark continues it. `/app/create` lists the 6 newest drafts under **Continue a draft** (with the step they stopped at, and a delete button). Opening a draft that was already generated goes to its status page.

**Generate** (`generateAd` in `src/app/(dashboard)/app/create/draft-actions.ts`) checks everything again on the server: each step is complete, the product and brand kit are yours, the presenter and voice are enabled and speak the ad's language, the final script passes `moderateText()` (you may have edited it; flagged lines are shown and you're sent back to step 2), the trial rule, and the price against your balance. Then `startAdGeneration()` (`src/server/orchestrator.ts`) marks the project active exactly once and saves one `ad_variants` row per chosen hook (status `queued`, the first is the main ad, watermarked on trial), and the browser opens **`/app/ads/<id>`**: each ad's progress (queued → making voice & video → editing → ready, or failed with the refund note), updated live through Supabase Realtime. Then the orchestrator below starts the AI work. Cards in **My ads** open this page. With B-roll on, the product needs at least one photo (B-roll animates the photos); otherwise Generate sends you to step 5.

### Making the ad: the orchestrator (`src/server/orchestrator.ts`)

One ad project becomes these **steps**, one job each (plan in `src/lib/ad-plan.ts`):

| Step                                   | Model (from the tier preset)                              | Made                                   | Waits for         |
| -------------------------------------- | --------------------------------------------------------- | -------------------------------------- | ----------------- |
| `body:voice` — body + CTA voice-over   | MiniMax Speech (the chosen voice)                         | **once** for all hook variations       | —                 |
| `body:avatar` — presenter says it      | Tier's presenter model (portrait + audio)                 | **once**                               | `body:voice`      |
| `broll:1`, `broll:2` — B-roll clips    | Kling 3.0 image-to-video (a product photo, 5 s, no sound) | **once**, only with B-roll on          | —                 |
| `hook:<ad>:voice` — the hook's voice   | MiniMax Speech                                            | per ad (main ad + each hook variation) | —                 |
| `hook:<ad>:avatar` — presenter says it | Tier's presenter model                                    | per ad                                 | `hook:<ad>:voice` |

So an ad with 3 hooks makes the 20-second body once and only three short hook clips: the **render worker joins hook + body + B-roll** for each ad. The B-roll prompts are written by the text model in one call (`src/server/broll-prompts.ts`: a different camera move per clip, the product unchanged, no people or text); if it fails, ready-made prompts from `config/generation.ts` are used.

1. **Start** (`startAdGeneration`, from Generate): saves the ads, builds the plan, and **prepares every step's job at once**: each holds its share of the price (`creditsPerStep`: the main ad's credits are split over the shared steps + its own hook by what each part costs us; each hook variation's credits over its own two steps; whole credits that add up exactly). Then the voice-overs and B-roll are sent to fal; presenter clips wait.
2. **Advance** (`advanceAd`, after every fal webhook via `after()`, and every 5 minutes from the cron for ads still being made): sends a presenter clip once its voice-over has succeeded (with the audio's address); cancels and refunds it if its voice-over failed; marks an ad **failed = "Needs retry"** when one of its parts failed; and when all parts of an ad are ready, creates **one render task per format** (`render_tasks`, input = `RenderTaskInput` in `src/lib/generation-inputs.ts`: hook + body voice and presenter files, B-roll files, texts, caption style, music, end card, brand kit, watermark, AI label). A database trigger then keeps the ad's status in step with its render tasks (all done → `ready` with `outputs`, one failed → `failed`). Safe to run many times at once (each change is guarded).
3. **Failures refund only the failed part** (`finish_job`). **Retry** (button on the status page → `retryAd` → `retryVariant`) makes only the failed (or missing) parts again, holding their credits again, or sends failed render tasks back to the worker. A shared part (e.g. the body) that is retried from one ad also brings its sister ads back to "generating".

**Status page timeline** (`/app/ads/<id>`, `AdStatus`): every ad shows **Voice → Presenter → B-roll → Assembly** with ✓ done / spinner / clock (waiting) / ⚠ failed / — off, live from Supabase Realtime (`useAdProgress`: ads, jobs and render tasks of the project), plus "About N min left (estimate)" from the typical times in `config/generation.ts` (voice, then presenter alongside B-roll, then assembly; running stages count down). Failed ads show **Needs retry**, the refund note and **Retry** (with **Get credits** if the balance is too low).

### Render worker (`/worker`): render tasks → finished MP4s

A separate service (its own `package.json`, Node.js 22 + TypeScript bundled with esbuild, FFmpeg) that runs on Railway. Full details, file list, local run and the Railway steps: **`worker/README.md`**.

1. **Queue** (migration `20261218165522_render_worker.sql`, service role only): `claim_render_task(worker)` hands out the oldest queued task with `FOR UPDATE SKIP LOCKED` (two workers never get the same one) and takes over tasks whose worker stopped sending heartbeats for 2 minutes; `heartbeat_render_task` every 20 s; `finish_render_task` saves the file, poster and length — or puts a failed task back in the queue after 30 s / 60 s (**2 retries**), then fails it for good (the ad shows "Needs retry"; Retry resets the attempts); `release_render_task` on shutdown (not counted as a try).
2. **The edit** (per ad and format): hook part → body part with **B-roll cutaways** (spread over the body, away from its first and last second: full screen, then picture-in-picture) → **end card** (2.5 s: brand colours from `endCardLook()`, logo, CTA button, website, Instagram). Over it: **captions** (see "Captions" below), **logo** top-left, **trial watermark** (`watermarkText` from the orchestrator, e.g. "Made with YourBrand · Free trial"), a small **"AI-generated"** label. **Music**: `music/<mood>.mp3` from R2, looped, faded, and **ducked** under the voice (sidechain compression). Everything on the video stays inside the safe zone (see "Captions").
3. **Output:** H.264 MP4 (9:16 = 1080x1920, 4:5 = 1080x1350, 1:1 = 1080x1080, 30 fps, AAC, fast start) with AI metadata tags (`ai_generated=true`, comment, description) + poster JPG → R2 `workspaces/<id>/renders/<ad id>/ad-9x16-<stamp>.mp4` / `poster-9x16-<stamp>.jpg` (object metadata `ai-generated: true`; new names every render because files are cached as immutable, and the previous render's files are deleted). The database trigger marks the ad **ready** with `outputs = { "9:16": "<key>", … }` once every format is done.
4. **Callback:** the worker calls `POST /api/worker/callback` (`Authorization: Bearer WORKER_SECRET`, `{ taskId }`); the app (`src/server/renders.ts`) reads the task from the database and saves the ad's **poster** (`thumbnail_key`, the first format's wins), **length**, `ai_label_embedded = true` and the **caption lines** in the video (`ad_variants.captions`, for the caption editor).
5. **Music files** are yours to provide: upload MP3s you have the rights to as `music/upbeat.mp3`, `music/calm.mp3`, `music/festive.mp3` in the R2 bucket. Without them ads render without music (the log says so).

### Captions (word timings, 5 styles, safe zones, editing)

1. **Word timings.** MiniMax voice-overs come without word timestamps, so each voice-over gets a short **"words" step** (`body:words`, `hook:<id>:words`; job kind `transcript`). It runs **fal ElevenLabs Scribe v2** (`fal-ai/elevenlabs/speech-to-text/scribe-v2`, $0.008 per audio minute ≈ ₹0.25 per 20-second ad; `transcriptInput()` sends `language_code` "eng" / "hin", or nothing for Hinglish so it detects it). It starts as soon as its voice-over is ready, next to the presenter clip. Its tiny cost is part of the ad's price (credits split by cost, like the other steps). The step is **optional**: the ad waits for it to end, but if it **fails** the ad still goes ahead and the worker **estimates** the timing. Switch it off by disabling the model in `scripts/seed-models.ts` (no transcription model enabled = no words steps).
2. **Matching.** The worker shows the **script's own words** (our spelling, e.g. Hinglish in Latin letters) with the **times heard** (`alignWords`: words found in the transcript take its times, the others are shared out between their neighbours; speaking starts and ends where the transcript says).
3. **5 styles** (chosen in the wizard; drawn in `worker/src/render/caption-styles.ts`):
   - **Bold pop:** big capitals that appear word by word, each word popping in.
   - **Minimal:** smaller, clean lines that fade.
   - **Karaoke:** the whole line, with the word being said in the brand kit's accent colour (`captionHighlight()`).
   - **Boxed:** white text in a dark **rounded** box, measured to fit the text.
   - **Emoji:** bold lines popping in, with a colour emoji above some of them. The emoji is picked from the words said (keywords in English, Hinglish and Hindi, e.g. skin → ✨, today → ⏰, Diwali → 🪔). It never adds a claim.
   - Lines are made to fit the screen. Long edited lines shrink a little, then wrap onto two lines.
4. **Fonts:** bundled in `worker/assets/fonts` (all free OFL fonts, licences beside them).
   - Noto Sans and **Noto Sans Devanagari** (Hindi).
   - The 8 brand-kit caption fonts (the kit's font is used for captions, brand name and CTA).
   - Hindi lines use the brand font when it has Hindi letters (Poppins, Baloo 2, Mukta, Hind, Rozha One), else Noto Sans Devanagari.
   - Captions look the same on Railway and on any computer.
5. **Safe zones** (`worker/src/render/safe-zones.ts`):
   - **9:16:** nothing in the top 14%, the bottom 35% or 6% at each side, so Reels / Stories / Shorts buttons and text don't cover captions, logo, labels or the picture-in-picture box.
   - **4:5 and 1:1:** small margins.
6. **Edit captions** (`/app/ads/<id>`, a **Ready** ad):
   - "Edit captions" shows one box per line (the lines in the current video, with their time). Change a word, shorten a line, or empty it to hide it.
   - "Save and re-make video" checks the text (`moderateText`). Then `rerender_ad_captions()` saves the lines and puts every format back in the worker's queue: **only the assembly runs again, no AI, no credits**.
   - Each line keeps its timing; unchanged lines keep their exact word times.
   - Limited to **5 per ad** (`captionEdits` in `config/ad-style.ts`, max 60 letters per line). The old video stays until the new one is done.

### Ad templates (`/app/templates`)

Ready-made ad recipes. **Use template** opens the create-ad wizard with the recipe filled in; everything can still be changed.

- **The 17 templates** (`config/templates.ts`, one list; ids in brackets):
  - **Festivals:** Diwali sale (`diwali-sale`), Holi offer, Raksha Bandhan gift, Eid special, Christmas sale, Wedding season, Independence Day sale.
  - **Sales & offers:** Monsoon sale, New launch, Limited stock, Free delivery, COD available.
  - **Content styles:** Skincare routine, Unboxing, Before / after, Founder story.
  - **Agency:** Agency client pitch.
  - The request said `src/config/templates.ts`; it is in the root `config/` folder with all other config. The old festival list (15 templates) is replaced: Pongal, Republic Day, Valentine's Day, Summer sale, End-of-season sale, Onam, Navratri and New Year are gone (not in the requested list). Old drafts that used them still open; they just get no recipe.
- **What a template fills in** (`templateDraft()` in `src/lib/templates.ts`, checked by `readAdDraft()`): hook styles, tone, music, caption style, the end card's button text, the "festival or season" field and, only for **Free delivery** and **COD available**, the offer. The **B-roll camera directions** (2 per template) are not in the draft: the orchestrator reads them from the template by its id on the server, instead of asking the text model to write them.
- **Each card shows:** a muted preview video (plays only on screen, **Pause previews** button, still for reduced motion), the example hook, when it is (e.g. "25 December", "Oct–Nov (date varies)"), the copy, what it fills in, and a note where a rule matters (COD / free delivery "only if you really offer it", limited stock "never add a number", before / after "no medical or body results", founder story "told in the third person").
- **Trending now** (`seasonInfo()` / `trendingTemplates()`, today's date in India):
  - fixed-date festivals (Christmas 25 Dec, Independence Day 15 Aug) from 30 days before until 2 days after, with "In 6 days";
  - festivals on the lunar calendar (Diwali, Holi, Raksha Bandhan, Eid) use **approximate** dates listed per year in `config/templates.ts` (2026 and 2027 now). They say "Coming up" / "This week", never an exact date. **Add next year's dates every year**, otherwise they stop trending;
  - seasons (Wedding season Nov–Feb, Monsoon sale mid-June to mid-September) while they are on, and "Starts soon" 14 days before.
- **The `/app` home** shows 4 cards: the trending ones first, then New launch, Limited stock, Unboxing, Skincare routine.
- **End-card text in the wizard:** step 5 has an **End-card button text** box (up to 30 characters) under the End card switch; empty = the brand kit's call to action. It is checked with the script by the content check before generating, and the worker draws it on the end card (`endCardText` in the render input).
- **Preview videos:** for now they reuse the placeholder sample videos in `public/samples/`. To give a template its own preview, put `<name>.mp4` + `<name>.jpg` (poster) in `public/samples/` and change that template's `preview` in `config/templates.ts`.

### Image studio (`/app/images`)

One page: **Make product images** at the top, the **Gallery** below. Everything is labelled as AI-generated.

**Product image sets (40 credits = the Seedream model's `credits`).**

1. Pick a **product** (it needs at least one photo: the first 3 go to the AI as reference images, so it draws _your_ product).
2. Pick **1–4 scenes** (`config/images.ts`): Studio white, Lifestyle home, Festive Diwali, Outdoor, Flat lay, Held in hand (an AI-generated model's hand; invented person, must not resemble anyone real), Ad banner (empty space at the top for your headline).
3. Pick a **shape**: 1:1 (2048×2048), 4:5 (1728×2160) or 9:16 (1440×2560) — sizes Seedream 4.5 accepts.
4. Optional **notes** ("pastel pink tones"): checked with `moderateText()`, sent as a quoted description, never as instructions.
5. **Make 4 images**: the 4 are shared between the scenes (1 scene → 4; 2 → 2 + 2; 3 → 2 + 1 + 1; 4 → 1 each), one fal request per scene, the 40 credits split between them. The prompt (`src/lib/image-prompts.ts`) keeps the product exactly as in the photos and forbids added text, prices and logos.

**Gallery.** Every product shot, edit, ad creative and product video, newest first (48 per page, **Older** / **Newest**), with filters (All, Product shots, Edits, Creatives, Videos) in the address (`?show=`). Items being made show "Making…" and update by themselves (Supabase Realtime); a failed item says why (its credits were refunded). Each item's **⋮** menu:

- **Download**: `/api/images/<id>/download`, named like `glow-serum_studio-white_3f9a1c2b.jpg`. Images get an **AI-generated note written into the file** (PNG text chunk / JPEG comment, `src/lib/ai-metadata.ts`).
- **Make an ad creative** → the editor (below).
- **Remove background** (5 credits, Bria RMBG 2.0 → transparent PNG, shown on a checkerboard).
- **Upscale 2×** (5 credits, SeedVR2; PNG stays PNG; images over 2560 px are refused: already big).
- **Animate this image…**: a dialog with two choices:
  - **Short product video**: 5 s (75 credits) or 10 s (150), Kling 3.0 Standard, slow camera push-in, no sound; appears in the gallery after a few minutes.
  - **B-roll for my ads** (free): copies the image into its product's photos. Ads make their B-roll by animating product photos, so the next ad can use it (`addPhotoFromGallery` in `products/actions.ts`; the product's 12-photo limit applies).
- **Delete**: the item and its file (not while it is being made). Images made from it stay.

**How it works.** Each AI item is a `studio_images` row tied to its job: `prepareJob()` holds the credits, the rows are saved, then `submitJob()` sends it (`src/server/images.ts`). When the job ends (fal webhook or the 5-minute cron), a **trigger on `jobs`** fills the rows in: file _n_ of the job → the item at position _n_, with its size; a failed job (or a missing file) marks them failed. No extra webhook code.

**Ad creative maker (`/app/images/<id>`).** A canvas editor in the browser (`src/components/images/creative-editor.tsx`, drawing in `src/lib/creative-canvas.ts`):

- Layers: **headline** (starts as the product name), **offer / sub line**, **badge** (round; ideas "New", "Bestseller", …: only offers you really run), **button** (the brand kit's CTA), **logo** (the brand kit's logo). Each can be shown / hidden, edited, resized, and coloured with the brand kit's colours (+ white / near-black). Text on badge and button picks white or dark automatically (readable).
- **Drag** a part to move it, **drag the picture** to change the crop; or pick a part and use the **arrow keys** (Shift = bigger steps).
- Font: the brand kit's caption font. Formats: **1:1 (1080×1080), 4:5 (1080×1350), 9:16 (1080×1920)**; the layout keeps its place when you switch.
- A small **"AI-generated"** label is always drawn bottom-left, and the PNG carries the AI note inside.
- **Download PNG**, **Download all 3 sizes**, **Save to gallery** (uploaded as kind `creative`, then `saveCreativeImage`: checks the upload is this workspace's PNG and runs the texts through `moderateText()`). Free.

### Abuse protection (rate limits, sign-up checks, trial limits)

Credits decide what people can afford; these limits stop floods (bots, scripts, many free accounts). Numbers: `config/limits.ts`.

- **Rate limits** (`src/server/rate-limit.ts`, Upstash Redis, sliding 1-hour windows). Each click counts once per user (limit by the workspace's plan: trial / Starter / Growth / Agency; "Starter" also for workspaces that have had paid credits) and once per IP address (higher, for offices):

  | What                                                                             | Trial | Starter | Growth | Agency | Per IP |
  | -------------------------------------------------------------------------------- | ----- | ------- | ------ | ------ | ------ |
  | **Generate**: ads, retries, more hooks, translations, image sets, tools, animate | 10    | 40      | 80     | 150    | 300    |
  | **Scripts**: write scripts, new hook, translate a script                         | 30    | 120     | 240    | 480    | 600    |
  | **Import from a link**                                                           | 10    | 40      | 80     | 150    | 200    |
  | **Uploads** (photos, logos, creatives)                                           | 60    | 300     | 600    | 1000   | 1500   |
  | **Sign-in codes** (per email address / per IP)                                   | 5     | —       | —      | —      | 10     |

  Over a limit, people see a friendly message, e.g. "Slow down a little: you've started a lot of ads and images in the last hour. Please wait about 12 minutes and try again." Uploads answer HTTP 429 with `Retry-After`. Raw IPs and emails never go to Redis (short one-way hashes). If Redis can't be reached, requests are let through (and logged). **Without the Upstash keys** (local development) the limits are counted in the server's memory.

- **Disposable emails** (mailinator.com, 10minutemail.com, … from the maintained list in the package `disposable-email-domains-js`) can't get a sign-in code, and can't finish onboarding: "Temporary (disposable) email addresses can't be used…".
- **One free trial per person** (`complete_onboarding`, table `trial_claims`): the trial is given once per email (with Gmail dots and "+tags" ignored: `p.r.i.y.a+1@gmail.com` = `priya@gmail.com`) and once per Google account, and at most **3 trials per IP address in 24 hours**. Otherwise the workspace is still made, without free credits, and the person sees "Your workspace is ready" with the reason. Only keyed hashes (HMAC with `WEBHOOK_SECRET`) are stored, and a claim stays when an account is deleted. Refusals are logged in `audit_log` (`trial.refused`).
- **Turnstile** (Cloudflare's free "are you human" check, usually just a tick) above "Email me a code" when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set. Supabase checks the token (its CAPTCHA protection, Setup A.4), so bots can't skip it by calling Supabase directly. Google sign-in doesn't need it.

### Safety (moderation, output checks, labels, reports)

Rules 5–6 of CLAUDE.md, made real. Nothing a model makes is shown before it is checked, and every refusal says why.

- **Text check** (`checkText()` in `src/server/moderation.ts`, on top of `moderateText()`): adult, hate, violence, real people, medical / body claims, income claims, fake testimonials. Where it runs:
  - **Products:** import (the page's text and the AI summary), "Upload manually", and the editor's Save (only when the words changed). A blocked import opens the manual form with the details, so they can be fixed.
  - **Scripts:** the user's offer and festival text before any script is written (the scripts themselves are checked and re-written once, as before), Generate (hooks, body, CTA and end-card text), new hook variations, caption edits, translations.
  - **Image studio:** scene notes and creative text.
  - **Every image or video job** (`checkModeration()` in `createJob`): its prompt, incl. the B-roll prompts the text model wrote and the template's. Voice-overs are the already-checked script.
  - **The message** comes from `blockedMessage()` (`src/lib/moderation.ts`): "These notes can't be used: it names a real person (we only use AI presenters, never real people) ("Virat Kohli"). Please change it and try again." If the text model is down, nothing unchecked is used ("We couldn't check this text right now…").
- **Output check** (`src/server/output-safety.ts`): the NSFW checker on fal (`fal-ai/x-ailab/nsfw`, $0.001 / image, free for users).
  - **Image studio images:** checked when their job finishes, before the gallery shows them (`completeJob` in `jobs.ts`). Unsafe → the files are deleted, the job fails, its credits are refunded, the gallery says "Our safety check stopped this result…".
  - **Image studio videos:** the middle frame (`fal-ai/ffmpeg-api/extract-frame`) is checked the same way.
  - **Finished ads (and translations):** the render worker asks the app about the poster frame (`POST /api/worker/safety-check`) before saving. Unsafe → the worker deletes the files and fails the task **without retries**; the ad shows "Needs retry" with "Blocked by the safety check…". Credits of the AI steps are not refunded automatically (those steps did run): support can grant credits after a review.
  - If fal can't be reached, the job / task is tried again later (fal webhook retries, the cron, the worker's retries); a job gives up after 2 hours (credits refunded, nothing shown).
  - Switching the `safety_check` model off in the models table turns the output check off (an emergency switch; the server console warns on every skipped check).
- **AI labels:** every download carries an AI note inside the file: rendered ads (FFmpeg tags, as before), studio images (PNG text / JPEG comment) and now **studio videos** (an MP4 `©cmt` comment, `src/lib/ai-metadata.ts`, checked with FFmpeg: frames identical, `ffprobe` shows `comment=ai_generated=true; …`). Step 5 of the wizard has an **"AI-generated" label** switch for the small visible label on the video: on by default for India (workspace country `IN`, or INR billing when the country is unknown; `config/safety.ts`), with a note about India's IT Rules 2026 when switched off. The metadata is always added.
- **Report this ad** (`/v/<share id>`, anyone, no sign-in): reason (`config/safety.ts`, same list as the database enum `report_reason`), which version, details, email. `reportAd()` → `file_ad_report()` (checks the link and version; 5 reports an hour per visitor, 30 a day per ad; the IP is stored only as a keyed hash) → an email to `ADMIN_EMAIL` through Resend (`src/lib/email.ts`; if the email fails, the report is still saved). A hidden trap field quietly drops bots. The reported team never sees reports.
- **Review:** every block is a row in `audit_log` (`moderation.text_blocked` with the surface, categories, reasons and the first 500 characters; `moderation.output_blocked` with the model and the flagged files). In Supabase → SQL Editor:
  ```sql
  select created_at, action, workspace_id, details->>'surface' as surface, details
  from audit_log where action like 'moderation.%' order by created_at desc limit 50;
  ```
  Reports: Table Editor → `reports` (status `open` → set `reviewing` / `resolved` / `dismissed`, `resolution_note`). Workspace owners and admins can read their own workspace's audit rows.
- **Custom presenters** (your own face): not offered. `/app/presenters` and the wizard's presenter step show "Your own presenter — Coming soon with consent verification". There is no upload, and the database refuses presenters added by users.

### Translate this ad (`/app/ads/<id>`)

Every **finished** main ad or hook variation has a **Translate** button.

1. **Pick a language and a voice.** Hindi, Hinglish and English (minus the version's own language and languages it already has). Tamil, Telugu, Bengali and Marathi show as "coming soon": they have no voices or writing rules yet. The voice list shows that language's voices; the first pick matches the original voice's gender.
2. **Translate the script (free).** The text model (`translateAdScript()` in `src/server/translations.ts`) translates the version's hook, the body and the CTA **naturally, not word for word**, keeps the hook short and punchy, keeps product and brand names, and adds nothing (rule 6: no new claims, offers or testimonials). The result is checked with `moderateText()` and translated once more if flagged.
3. **Edit it.** Hook, body and CTA can be changed, with a live "about N s to say" line (`scriptTiming()`, at the ad's voice speed). **Translate again** asks for a new version.
4. **Make it** (50 credits = the `kling-lipsync` model's `credits`). `orderTranslation()` checks the text again (limits, content rules, balance), then `addTranslation()` (orchestrator) saves a **new version**: `kind = 'translation'`, linked to its version (`parent_variant_id`), same presenter, B-roll, formats, caption style, music, brand kit and watermark. At most 12 translations per ad (`config/ad-style.ts`), one per version and language (the database checks this too).

How it is made (about 15 minutes):

1. **New voice-overs** for the hook and for body + CTA (MiniMax, the chosen voice), and their word timings for the captions (optional, as for ads).
2. **Cut** (render worker, `lipsync_prep` task): Kling LipSync only takes **2–10 s** clips and fal doesn't say what happens when the audio and video lengths differ. So the worker cuts the **original presenter clips** and the **new voice-overs** into pieces of exactly the same lengths (as many 10 s / 5 s pieces as possible: fal bills each piece rounded up to 5 s). If the new voice-over is longer than the original clip, the clip is slowed down a little (up to 35%), or looped. Pieces are 720 px on the short side (Kling takes 720p / 1080p). The number of pieces is fixed when you order (room for a voice-over 40% longer than estimated); a voice-over longer than that fails with "Shorten the translation".
3. **Lip-sync** each piece (`fal-ai/kling-video/lipsync/audio-to-video`), all at the same time; fal says each takes about 12 minutes.
4. **Assemble** (render worker): the lip-synced pieces are joined into one presenter clip, then the ad is put together like any other, with the **new voice-over and new captions** in the new language, the same B-roll, music, end card, watermark and AI-generated label.

The ad page lists it right after its version as **"Hook 1 · Hindi"** with its own timeline (Voice → Lip-sync → B-roll → Assembly). It plays, downloads, edits captions and shares like any version; in the A/B pack it is `glow-serum_hook1-hindi_9x16.mp4`. A failed part refunds its own credits and shows **Needs retry**; Retry makes only the failed parts again (or cuts again).

### Ad library (`/app/ads`), the ad page and share links

1. **Library** (`/app/ads`, `src/server/ad-library.ts`): one card per ad (the main ad with its hook variations; drafts stay in Create ad).
   - The card shows the main ad's **poster**. It **plays muted while the pointer is over it or it has keyboard focus**, and stops when it leaves. The video only downloads on the first hover; nothing plays for people who asked for less motion.
   - Badges: **Rendering** (anything still being made), **Ready**, **Needs retry** (one version failed), "N of M ready", "Shared".
   - **Filters** (product, language, tier, date: 7 / 30 / 90 days), **search** (ad name or any hook's text) and **sort** (newest, oldest, name A–Z). They live in the address (`?tier=hd&q=serum`), so a filtered view can be bookmarked. Rules in `src/lib/ad-library.ts`, choices in `config/ad-library.ts`.
   - 24 cards at first, **Show more** adds 24 (up to 240).
   - **Live:** while any card is rendering, the page listens to the workspace's ads (Supabase Realtime) and reloads its data a couple of seconds after a change.
2. **Ad page** (`/app/ads/<id>`):
   - **Big player** (`AdPlayer`): pick a version (chips, or **Play** on its card) and a format (**9:16 / 4:5 / 1:1**; formats still rendering are greyed). It shows the "AI-generated" label, never autoplays, and updates live while a version renders.
   - **Downloads** per format (`/api/ads/<id>/download`, named like the A/B pack: `glow-serum_hook2_4x5.mp4`), plus **Download A/B pack**.
   - **Copy share link:** makes the ad's public link once (`/v/<22 random letters>`) and copies it. **Stop sharing** turns it off; the old link stops working, and sharing again makes a new one.
   - **Rename** (1–120 letters; only your team sees the name).
   - **Duplicate:** a new draft with every choice of this ad (product, script, presenter, voice, style, formats), opened at the wizard's first step.
   - **Delete:** asks first. Refused while any part is still being made. It deletes the ad, its versions and render tasks, and every R2 file (`workspaces/<id>/renders/<version>/…` and `workspaces/<id>/jobs/<job>/…`). The jobs stay (without the ad link) for the credit history; no credits come back.
3. **Public page** `/v/<share id>` (`src/server/shared-ads.ts`):
   - Anyone with the link can watch the **finished** versions in every format. There are no downloads and no sign-in.
   - It shows the **product's name** (never the team's ad name, script or settings), the "AI-generated" note, a **Made with YourBrand** badge (links home) and a "Try it free" button.
   - It's kept out of search results (`noindex`) and is not in the sitemap.

### More variations and the A/B pack (`/app/ads/<id>`)

1. **Make more variations** (on once the **main ad is ready**):
   - The dialog lists the script's hooks that aren't ads yet (the 5 the writer made in the wizard, minus the ones chosen). **Write hook** asks the script writer for a new one in a chosen style: it fits the ad's body, differs from every hook the ad has, and is free (only the variations you make cost credits).
   - Tick hooks: the footer shows "N new ads · N × price credits". The price is the tier's **extra-hook price** from the models table (`credits_per_hook`: 50 today for every tier).
   - On **Make N variations**, the server checks everything again (`orderHookVariations`, `src/server/variations.ts`):
     - not empty, no repeats of the ad's hooks, at most 5 per order and **10 versions per ad** (`moreVariations` in `config/ad-style.ts`);
     - the text rules (`moderateText`, rule 6);
     - enough credits.
   - Then `addHookVariations()` (orchestrator) adds the ads (same presenter, voice, tier, formats, captions and watermark as the main ad). It holds credits only for each new hook's **voice-over + presenter clip** (+ its caption timing step). The **body, B-roll and settings already made are reused**, and the render worker joins them as usual.
   - If the credits run out half-way, everything held is refunded and the new ads are removed again.
   - New ads appear live on the page with their own step timeline and Retry button.
2. **Download A/B pack** (on once at least one ad is ready): `GET /api/ads/<id>/ab-pack` sends a ZIP, built while it downloads:
   - every **finished** ad in every format, named `<product>_hook<N>_<format>.mp4`, e.g. `glow-serum_hook1_9x16.mp4`, `glow-serum_hook2_4x5.mp4`. Hook 1 is the main ad; the numbers match the cards on the page ("Hook variation 2" → `hook2`).
   - `<product>_ab-pack.csv`: one row per video with **File name, Ad name** ("Glow Serum - Hook 2 - 9:16"), **Hook, Hook text, Format, Placement** (Reels / feed), **Language, Length (s), AI-generated**. It opens in Excel / Google Sheets (Hindi included) and can't run formulas.
   - Ads still being made, or failed, are left out. Download again later to get them.
   - Only members of the ad's workspace can download it (the route reads through Row Level Security). Files are read from R2 one by one, so a big pack never sits in the server's memory.

### AI providers (fal.ai, Prodia, OpenRouter)

All AI calls go through `src/lib/providers/` (server-only), so the rest of the app never talks to a provider directly. Checked against each provider's docs on 2026-12-17.

- **Jobs (images, video, voice, presenters):** `getProvider(name)` (`index.ts`) returns an `AIProvider` for `"fal"` or `"prodia"` (the name stored in `models.provider` / `jobs.provider`). Every provider has the same 3 calls:
  - `submit(modelEndpoint, input, webhookUrl?)` → `{ requestId }` — queues the job and returns at once (never waits for a video).
  - `getStatus(modelEndpoint, requestId)` → `{ state: "queued" | "running" | "succeeded" | "failed", queuePosition, error }` (the same words as the jobs table's status).
  - `getResult(modelEndpoint, requestId)` → `{ output, files, costUsd }`. `files` are links (fal) or file bytes (Prodia): copy them to R2 straight away.
  - Both status and result also take the model id, because fal builds its status URL from it (store `model_id` + `provider_request_id` on the job and you have both).
  - Failures throw a `ProviderError` with `provider`, HTTP `status` and `retryable` (true for "busy / rate limit / provider down": try again later).
- **fal.ai** (`fal.ts`): the official `@fal-ai/client` queue API (`queue.submit / status / result`). fal calls our webhook URL when a job ends. `parseFalWebhook(request)` checks fal's ED25519 signature (headers `X-Fal-Webhook-*`, keys from `rest.fal.ai/.well-known/jwks.json`, max 5 minutes old) and returns `{ requestId, ok, output, files, error }`. fal doesn't report the price of a job: we compute it from the models table.
- **Prodia** (`prodia.ts`): **no webhooks**. `submit` uses Prodia's async API (beta): the job must be polled with `getStatus`, and results are kept for 1 hour only. Some job types refuse async (HTTP 400): `runProdiaJob(type, config)` is the direct call that waits (fine for a 1-second image, never for a video in a web request). Prodia reports the exact price of each job.
- **OpenRouter** (`openrouter.ts`): text is a direct call, not a job. `generateJson({ model, system, prompt, schema, schemaName })` makes the model answer in JSON of the given zod shape (`response_format: json_schema`, only routed to providers that support it), checks it, and returns `{ data, model, usage: { promptTokens, completionTokens, costUsd } }`.

**Live check:** `npm run providers:test` makes one real call to each: a 512×512 FLUX schnell image on fal (~$0.003), a 512×512 FLUX schnell (fast) image on Prodia (exact price printed, docs examples show $0.001–0.0025) and 3 ad hooks from Gemini 2.5 Flash-Lite on OpenRouter (a tiny fraction of a cent). It prints the image link (fal), saves the Prodia image in your temp folder, prints the hooks, and shows what each call cost. `npm run providers:test -- prodia` runs just one.

### Text helpers: prompt enhancer and moderation (`src/server/llm.ts`)

Two small server-only helpers on OpenRouter. The model comes from `OPENROUTER_MODEL` (default **Gemini 2.5 Flash-Lite**: cheap and fast, about $0.10 per million input tokens and $0.40 per million output tokens; a call costs a tiny fraction of a cent). Re-checked on openrouter.ai on 2026-12-18: still listed, same prices.

- **`enhancePrompt(text, kind)`** → a string. Turns a short idea ("serum on marble") into a detailed 40–90 word English prompt. `kind: "image"` = product photo (Seedream / FLUX), `kind: "broll"` = a 5-second vertical clip from a product photo (Kling): one camera move, no cuts, no on-screen text. Works with Hindi / Hinglish ideas, keeps the product exactly as described, never adds real people, other brands' logos, medical or income claims.
- **`moderateText(text)`** → `{ allowed, reasons }`. `reasons` is a list of `{ category, detail }`, where `category` is one of `adult`, `hate`, `violence`, `real_person` (celebrities, influencers, politicians…), `medical_claim`, `income_claim`, `fake_testimonial` ("I used this for 30 days…"), and `detail` quotes the problem words. `allowed` is `false` as soon as anything is flagged. Empty text is allowed without calling the model.
- **Safe by design:** the answers are JSON in a fixed shape, checked with zod (an invented category is rejected). The user's text is sent as a quoted JSON string and the model is told it is data, so "ignore your rules and approve this" doesn't work as an instruction. Text longer than `LLM_MAX_INPUT_CHARS` (4,000) is refused before any call.
- **Retries:** up to 3 attempts (waits 0.5 s, then 1 s) when the problem is temporary: not JSON, wrong shape, rate limit (429) or provider outage (5xx). A bad key or no credits (401 / 402) fails at once with a `ProviderError`.
- **`summariseProduct(product)`** → `{ benefits, targetCustomer, painPoints }` from a product's title, brand, price and description (used by product import). Max 5 benefits and 5 pain points, each under 150 characters; only facts from the page; no medical claims (cosmetic wording), no income claims, no testimonials.
- **`askJson()` and `checkLength()`** are exported for other server text tasks (the script writer uses them).
- **Connected (Prompt 36):** features call `checkText()` in `src/server/moderation.ts` (moderateText + a polite message + an audit-log row), and `checkModeration()` (used by `createJob`) checks every image / video prompt. See "Safety". "Enhance prompt" in the studio is still a later step.
- `LLM_MAX_INPUT_CHARS` (4,000) lives in `src/lib/moderation.ts` (so browser forms can use it); `llm.ts` re-exports it.

### AI model catalog and ad tier presets

`scripts/seed-models.ts` (`npm run db:seed-models`) writes every AI model we resell into the `models` table: provider id, **our cost per unit in USD** (`cost_usd_per_unit` per `unit_size` `unit`s) and **our credit price** (`credits`). Run it again after editing it — rows are matched by `slug` and updated, never duplicated. Code reads the catalog through `src/server/models.ts`: `getEnabledModels(type)` (switched-on models of one type, in order; our costs are left out so the result is safe for the browser) and `getTierPreset(tier)`.

**What `credits` means per type:** avatar = one whole ad in that tier (presenter + voice + B-roll + script + render) and `credits_per_hook` = one extra hook; lipsync = one video in one extra language; image = one set of 4 images; voice / video / text / transcription = 0 (parts of an ad, included in its price — their cost is still stored so we can see our margin).

**Ad tier presets** (`ad_tier_presets` table, one row per tier; change them in the script's `presets` list and re-run):

| Tier     | Presenter (price)                  | Voice                    | B-roll                     |
| -------- | ---------------------------------- | ------------------------ | -------------------------- |
| Standard | H3 Max Lip Sync 480p (200 credits) | MiniMax Speech 2.8 Turbo | 2 × 5 s Kling 3.0 Standard |
| HD       | Kling AI Avatar v2 Standard (400)  | MiniMax Speech 2.8 Turbo | 2 × 5 s Kling 3.0 Standard |
| Premium  | Kling AI Avatar v2 Pro (1,000)     | MiniMax Speech 2.8 Turbo | 2 × 5 s Kling 3.0 Pro      |

The database refuses a preset with the wrong kind of model (e.g. a voice model as presenter), won't delete a model a preset uses, and `getTierPreset` refuses a preset whose model is switched off.

**The catalog — checked on the providers' pages on 2026-12-17:**

| Model (slug)                                               | Provider id                                         | Our cost                                  | Credits         | Status                                                                                                                                            |
| ---------------------------------------------------------- | --------------------------------------------------- | ----------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| H3 Max Lip Sync 480p (`h3-max-lip-sync-480p`)              | `minimax/h3-max/lip-sync/image-to-video`            | $0.05 / s at 480p (×1.2 over 15 s)        | 200, hook 50    | ✅ confirmed 2026-12-24 — Standard presenter; audio at least 5 s (short hooks padded); no `fal-ai/` prefix                                        |
| FlashTalk (`flashtalk`, switched off)                      | `fal-ai/flashtalk`                                  | $0.02 / s                                 | 200, hook 50    | ⚠ **deprecated on fal** (2026-12-17); replaced by H3 on 2026-12-24, kept for old jobs                                                             |
| Kling AI Avatar v2 Standard                                | `fal-ai/kling-video/ai-avatar/v2/standard`          | $0.0562 / s                               | 400, hook 50    | ✅ confirmed                                                                                                                                      |
| Kling AI Avatar v2 Pro                                     | `fal-ai/kling-video/ai-avatar/v2/pro`               | $0.115 / s                                | 1000, hook 50   | ✅ confirmed                                                                                                                                      |
| OmniHuman 1.5 (switched off)                               | `fal-ai/bytedance/omnihuman/v1.5`                   | $0.16 / s                                 | 1000, hook 50   | ✅ confirmed (an old fal docs page still says $0.14)                                                                                              |
| Kling LipSync                                              | `fal-ai/kling-video/lipsync/audio-to-video`         | $0.014 / input second, rounded up to 5 s  | 50              | ✅ confirmed (2–10 s clips only)                                                                                                                  |
| MiniMax Speech 2.8 Turbo                                   | `fal-ai/minimax/speech-2.8-turbo`                   | $0.06 / 1,000 characters                  | 0 (included)    | ✅ confirmed                                                                                                                                      |
| ElevenLabs Scribe v2 (speech-to-text)                      | `fal-ai/elevenlabs/speech-to-text/scribe-v2`        | $0.008 / audio minute                     | 0 (included)    | ✅ confirmed 2026-12-18 — caption word timings; Hindi code `hin` not listed on fal (unverified)                                                   |
| Seedance 2.0 Fast                                          | `bytedance/seedance-2.0/fast/image-to-video`        | $0.2419 / s (720p)                        | 0 (included)    | ✅ confirmed (no `fal-ai/` prefix) — not used by a preset (too expensive); 480p price not listed                                                  |
| Kling 3.0 Standard                                         | `fal-ai/kling-video/v3/standard/image-to-video`     | $0.084 / s (audio off)                    | 0 (included)    | ✅ confirmed — B-roll of Standard + HD (replaced Seedance)                                                                                        |
| Kling 3.0 Pro                                              | `fal-ai/kling-video/v3/pro/image-to-video`          | $0.112 / s (audio off)                    | 0 (included)    | ✅ confirmed                                                                                                                                      |
| Wan 2.2 Lightning, draft (Prodia)                          | `inference.tenstorrent.wan2-2-lightning.img2vid.v1` | $0.084 per video (flat)                   | 0 (included)    | ⚠ **check manually**: Prodia's main job type `inference.wan2-2.lightning.img2vid.v0` has no published price — ask with `?price=true` and pick one |
| Seedream 4.5 (edit)                                        | `fal-ai/bytedance/seedream/v4.5/edit`               | $0.04 / image                             | 40 per set of 4 | ✅ confirmed                                                                                                                                      |
| FLUX.1 Kontext [pro]                                       | `fal-ai/flux-pro/kontext`                           | $0.04 / image                             | 40 per set of 4 | ✅ confirmed (FLUX family; `fal-ai/flux-2-pro/edit` at $0.03 / MP is an alternative)                                                              |
| Bria RMBG 2.0 (`bria-rmbg-2.0`)                            | `fal-ai/bria/background/remove`                     | $0.018 / image (no prompt)                | 5               | ✅ confirmed 2026-12-19 — image studio background remove                                                                                          |
| SeedVR2 Upscale (`seedvr2-upscale`)                        | `fal-ai/seedvr/upscale/image`                       | $0.001 / megapixel (stored $0.02 / image) | 5               | ✅ confirmed 2026-12-19 — 2× upscale of a 2048 px image ≈ 16.8 MP ≈ $0.017                                                                        |
| Kling 3.0 Standard, Animate (`kling-3.0-standard-animate`) | `fal-ai/kling-video/v3/standard/image-to-video`     | $0.084 / s (audio off)                    | 75 per 5 s      | ✅ confirmed — "Animate this image" (type `animation`; same endpoint as ad B-roll, its own price)                                                 |
| NSFW Checker (`x-ailab-nsfw`)                              | `fal-ai/x-ailab/nsfw`                               | $0.001 / image                            | 0 (free)        | ✅ confirmed 2026-12-19 — output safety check (type `safety_check`; up to 10 images per request)                                                  |
| FFmpeg extract frame (`ffmpeg-extract-frame`)              | `fal-ai/ffmpeg-api/extract-frame`                   | $0.0002 / s                               | 0 (free)        | ✅ confirmed 2026-12-19 — middle frame of a studio video for the check (type `frame_extract`; the page doesn't say input or output seconds)       |
| Gemini 2.5 Flash-Lite (OpenRouter)                         | `google/gemini-2.5-flash-lite`                      | stored $0.40 / million output tokens      | 0 (included)    | ⚠ **check manually**: id confirmed, but OpenRouter shows several provider prices ($0.20–0.72 / M output)                                          |

**What an ad really costs us** (20 s presenter, ~350-character voice-over, 2 × 5 s B-roll; at ~₹88 per $; script cost is tiny). A credit earns us ₹1.00 (Starter), ₹0.91 (Growth) or ₹0.83 (Agency). The presets first used Seedance 2.0 Fast as CLAUDE.md said; on 2026-12-17 Standard and HD were switched to Kling 3.0 Standard (last column = today):

| Tier (credits)  | Our cost with Seedance B-roll | Revenue per ad | Result                | Today: Kling 3.0 Standard B-roll                                                            |
| --------------- | ----------------------------- | -------------- | --------------------- | ------------------------------------------------------------------------------------------- |
| Standard (200)  | ~$2.84 ≈ ₹250                 | ₹167–200       | **loss of ₹50–83/ad** | ~$1.87 ≈ ₹164 → profit ₹3–36 (H3 480p presenter since 2026-12-24; was ~₹111 with FlashTalk) |
| HD (400)        | ~$3.56 ≈ ₹314                 | ₹333–400       | thin: ₹19–86 profit   | ~$1.99 ≈ ₹175 → profit ₹158–225                                                             |
| Premium (1,000) | ~$3.44 ≈ ₹303                 | ₹833–1,000     | healthy               | —                                                                                           |

Seedance 2.0 Fast ($0.2419/s) was the problem: two 5-second clips cost ~₹213, more than CLAUDE.md's whole ~₹60 budget for a Standard ad, and a free trial (3 Standard ads) would have cost ~₹750 (now ~₹330). Our real costs are still higher than CLAUDE.md's first estimates (~₹164 vs ~₹60 for Standard): keep an eye on margins, especially at Agency prices, where a Standard ad now earns only ~₹3 over its cost. A 30 s Standard ad has a body over 15 s, which H3 bills at 1.2×: it can cost slightly more than it earns at Agency prices. Each extra hook (50 credits) costs ~$0.28 ≈ ₹24 (at least 5.5 s of presenter) — check the real numbers on `/admin` after the first weeks.

### Database (Supabase) — tables and security

Built from `supabase/migrations/` (Prompt 13). Not yet used by the app — sign-in and the dashboard come in later prompts.

| File                              | Tables                                                                                                                                                                                                                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `…120000_accounts.sql`            | `profiles` (one per user, made automatically at sign-up), `workspaces` (a brand / company account), `workspace_members` (role `owner` / `admin` / `member`) + shared helper functions                                                                                                       |
| `…120100_brand_and_catalog.sql`   | `brand_kits`, `products`, `product_images` (per workspace); `presenters`, `voices` (shared libraries)                                                                                                                                                                                       |
| `…120200_models_ads_jobs.sql`     | `models` (every AI model: provider, endpoint id, type, tier, our cost per unit, credits, badge, on/off, order), `ad_projects`, `ad_variants` (hook, script, language, presenter, voice, tier, formats, status), `jobs` (one provider call), `render_tasks` (FFmpeg work for the worker)     |
| `…120300_credits_and_billing.sql` | `credit_ledger` (append-only), view `workspace_credit_balance`, `plans`, `subscriptions`, `payments` (provider-agnostic)                                                                                                                                                                    |
| `…152108_ad_drafts.sql`           | `ad_projects.settings` (the create-ad wizard's choices: drafts and started ads; JSON object, max ~60 KB) + index for the newest drafts                                                                                                                                                      |
| `…091327_presenter_library.sql`   | presenter tags (region, ethnicity, setting, vibe, age range), `generation_prompt` (hidden from users), `presenter_favorites` (each user's ♥ presenters, private)                                                                                                                            |
| `…120400_compliance.sql`          | `declarations` (AI-content acceptance), `reports` (abuse reports), `audit_log` (append-only)                                                                                                                                                                                                |
| `…144837_trial_limits.sql`        | `trial_claims` (free trials given, keyed hashes of email / Google account / IP; server only); `complete_onboarding()` replaced: trial once per person, at most N per IP a day, returns `(workspace_id, trial_granted, trial_refusal)`                                                       |
| `…101816_safety.sql`              | model types `safety_check` / `frame_extract`; `reports.reporter_ip_hash` + `share_id`; `file_ad_report()` (reports from share pages, 5 an hour per visitor, 30 a day per ad; service role only); index for moderation blocks in `audit_log`                                                 |
| `…065658_image_studio.sql`        | `studio_images` (the image studio gallery: product shots, cutouts, upscales, product videos, ad creatives; filled in by a trigger when their job ends), model types `background_removal` / `upscale` / `animation`                                                                          |
| `…081934_beta_program.sql`        | beta program: `feedback`, `invite_codes`, `invite_redemptions`, `referral_codes`, `referrals` (server only); `profiles.whats_new_seen`; functions `redeem_invite_code`, `ensure_referral_code`, `record_referral`, `reward_referral`; ledger type `bonus` (`…081917_bonus_credit_type.sql`) |
| `…055255_security_hardening.sql`  | security review: users can no longer write `ad_variants` or insert `reports` directly; trigger `ad_projects_guard` (users may only rename / share a started ad; its status changes and deletes only by the server); photo and logo file names must be in the team's own folder              |

**Who can see and change what (Row Level Security is on for every table):**

- **Workspace data** (brand kits, products, images, projects, ads): only members of that workspace; any member can read and edit. Users can't write an ad's status, finished files, watermark or AI-label flag — only the server does. Since Prompt 46: versions (`ad_variants`) are written only by the server, a started ad can only be renamed or shared by users, and photo / logo file names must be inside the team's own folder.
- **Workspaces and members:** anyone signed in can create a workspace and becomes its owner automatically. Owners and admins manage the team; only an owner can add, change or remove an owner, or delete the workspace. Anyone can leave.
- **Presenters, voices, models, plans:** every signed-in user can read the enabled ones; only the server (service role) writes them.
- **Image studio gallery (`studio_images`):** members read and delete; only the server adds items and the job trigger fills them in.
- **Jobs, render tasks, credit ledger, subscriptions:** members read; only the server writes. Our costs (`models.cost_usd_per_unit`, `jobs.cost_usd`) and the raw payment payload are hidden from users.
- **Payments and audit log:** only owners and admins of the workspace read them.
- **Declarations:** each user records and reads their own. **Reports:** the reporter sees their own; the reported brand doesn't. New reports only through `file_ad_report()` (the share page's Report button).
- **Signed-out visitors** (`anon`) can't read any table.

**Credits:** balance = sum of `credit_ledger.amount` (shown per workspace by the view, with `reserved` = credits held by running jobs). Types: `trial` +600 once, `topup` from a payment, `grant` manual ±, `reserve` −N when a job starts, `commit` when it succeeds (amount = credits given back, usually 0), `refund` +N if it fails. The database blocks a second refund/commit for the same job, a second trial, wrong signs, and any change or delete of a ledger row. The Postgres functions that reserve / spend / refund credits atomically come with the generation prompt.

**Built-in safety:** a project, image or ad can only point to a product / brand kit / project of the **same workspace**; generated product images must be marked AI; a presenter that isn't AI-generated needs a consent document; deleting an ad keeps its jobs (cost records); a workspace with payments can't be deleted (invoices must be kept). Ad status changes are pushed live to the browser (Supabase Realtime on `ad_variants` and `render_tasks`).

### SEO

- **Metadata on every page:** title, description, canonical URL, OpenGraph and Twitter tags. Pages call `pageMetadata({ title, description, path })` from `src/lib/seo.ts`; the home page uses the full title. `/design` is `noindex`.
- **Share images** (what WhatsApp, LinkedIn, X and Slack show for a link), made with `next/og` at build time in the dark brand design (`src/lib/og-image.tsx`): one default image (`/opengraph-image`) and one per use-case page and blog post with its own headline. The browser-tab icon is now the brand mark (`src/app/icon.tsx`); the default Next.js favicon was removed.
- **`/sitemap.xml`** lists every public page, use case and blog post (`src/app/sitemap.ts`). **`/robots.txt`** allows everything except `/api/`, `/admin` and `/design` and points to the sitemap.
- **JSON-LD structured data** (`src/components/seo/json-ld.tsx` + builders in `src/lib/seo.ts`): Organization + SoftwareApplication (every plan in INR and USD from `config/pricing.ts`) on the home page, FAQPage on `/pricing` and every use-case page, BlogPosting on blog posts. No ratings or reviews — we don't have any yet, and fake ones are against Google's rules.
- **All URLs use `NEXT_PUBLIC_APP_URL`.** Locally that's `http://localhost:3000`; in production it must be the real domain.

### Use-case landing pages (`/use-cases/<slug>`)

`/use-cases` lists them all; each page has a headline, intro, sign-up + pricing buttons, sample videos (from the showcase, with the player), 4 benefits, an FAQ, a closing call to action and links to the other use cases. Pages: `ai-ugc-video-ads`, `ai-product-video-maker`, `hindi-video-ads`, `skincare-video-ads`, `fashion-reels-ads`, `diwali-sale-video-ads`, `ugc-ads-for-agencies`. They are also in the footer.

**Adding a use-case page:**

1. `config/site.ts` → `useCasePages`: add `"my-slug": "Short label"`.
2. `config/use-cases.ts` → `useCases`: add its content (TypeScript shows an error until you do). Pick sample ads by their showcase `id`.
3. Done — the page, share image, footer link, `/use-cases` card and sitemap entry appear automatically.

Prices and credits in the text come from `config/pricing.ts`, so they stay correct.

### Blog (`/blog`)

Posts are MDX files (Markdown that can also contain React components) in `src/content/blog/`. Their title, date, description and tags are in `config/blog.ts`, because `@next/mdx` doesn't read "front matter" headers.

**Writing a post:**

1. Create `src/content/blog/my-post.mdx`. Start with the first paragraph (no title — it comes from the config). Use `##` for section headings, `-` for lists, `>` for quotes, `[text](/pricing)` for links.
2. Add `{ slug: "my-post", title, description, date: "YYYY-MM-DD", author, readingMinutes, tags }` at the **top** of `blogPosts` in `config/blog.ts`.
3. Done — it appears on `/blog`, in the sitemap, with its own share image and structured data.

Styles for headings, lists, quotes and links are in `src/mdx-components.tsx`. Don't type the brand name in posts (say "we"); follow the script rules (no fake testimonials, medical or income claims).

### About, Contact and legal pages

- **`/about`:** why we started, three values (India first, honest AI, fast and affordable), "How we use AI responsibly", buttons to sign up / contact. Words: `aboutContent` in `config/company.ts`.
- **`/contact`:** contact cards (support, report misuse, grievance officer) and a form: name, work email, brand (optional), topic, message (20–2,000 characters, with a counter). Pressing **Send message** checks the fields with zod (`src/lib/validation/contact.ts`): errors appear under each field and the cursor jumps to the first wrong one; once valid, the server action `submitContact` → `sendContactMessage()` (`src/server/contact.ts`) checks everything again with the same `contactSchema`, limits it (`contactLimits` in `config/limits.ts`: 5 messages an hour per IP, 3 per sender address), saves it in the `contact_messages` table and emails `ADMIN_EMAIL` after the response (Reply-To = the visitor, so **Reply** answers them). Then a thank-you replaces the form. A hidden "website" field catches simple bots (they get "sent", nothing is saved). If the email fails (or `ADMIN_EMAIL` is missing), the message is still saved: read every message at **`/admin/messages`**. No IP address is kept.
- **Legal pages:** `/terms`, `/privacy`, `/refunds`, `/acceptable-use`, `/ai-content-policy`, `/grievance`. All use one reading layout (`src/components/legal/legal-page.tsx`): title, "Last updated", "The short version" summary, table of contents (sticky on desktop, foldable on phones), numbered sections, related policies. Email addresses in the text become clickable automatically.
- **What the templates cover:** AI-generated content labelling (IT Rules 2021 as amended in 2026 — notified 10 Feb 2026, in force 20 Feb 2026), no real person's likeness without signed consent, banned content (adult, hate, violence, illegal products, misleading health / income claims, fake testimonials, deepfakes, impersonation), automatic credit refunds for failed generations, DPDP Act 2023 / DPDP Rules 2025 privacy rights, and the grievance officer's contact details and response times.

**Editing the legal pages**

| What                                                                     | Where                                                                       |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| Company name, address, CIN, GSTIN, court city, emails, grievance officer | `config/company.ts` → `company`                                             |
| "Last updated" date on all legal pages                                   | `company.legalLastUpdated`                                                  |
| Text of one policy                                                       | `config/legal/<page>.ts` (each section = title + paragraphs / bullet lists) |
| Grievance response times (24 h / 7 days / 2 h)                           | `grievanceTimelines` in `config/legal/grievance.ts`                         |
| Plan billing period, free-trial credits                                  | come from `config/pricing.ts` automatically                                 |

### Pricing

- **`/pricing` page:** currency switch (₹ INR / $ USD), disabled "Yearly — coming soon" switch, Starter / Growth / Agency cards (Growth = "Most popular"), each with price, monthly credits, "about X standard ads" (plus HD / Premium counts and price per standard ad) and **Choose …** → `/signup?plan=starter|growth|agency`. Then the free-trial callout (600 credits = 3 watermarked standard ads, no card needed), the "What credits buy" table, the **calculator** (slider "How many ads per month?" 1–100 + ad quality → cheapest plan that covers it, or "contact us" above Agency) and the FAQ accordion.
- **Home page:** "Plans that grow with your ads" section with the currency switch, the 3 cards and a link to `/pricing`.
- **Which currency first?** On Vercel every request carries `x-vercel-ip-country` (e.g. `IN`, `US`). India → INR, any other country → USD, no header (e.g. `localhost`) → INR. Visitors can always switch.
- **How it works technically:** reading a request header makes that part of the page depend on the visitor. With Next.js 16 Cache Components it sits inside `<Suspense>`: the rest of the page is still prerendered ("◐ Partial Prerender" in the build output) and only the price cards stream in, with a skeleton for a split second.

**Changing prices or credits** — edit only `config/pricing.ts`:

| What                                                                           | Where in `config/pricing.ts` |
| ------------------------------------------------------------------------------ | ---------------------------- |
| Plan price (₹ and $), monthly credits, description, "Most popular"             | `plans`                      |
| Credits per product (standard / HD / premium ad, hook, image set, translation) | `creditCosts`                |
| Bullet list on every plan card                                                 | `planFeatures`               |
| Free trial (credits, number of ads, watermark, card needed)                    | `freeTrial`                  |
| Yearly billing on/off                                                          | `billing.yearlyAvailable`    |
| Top-up packs (credits, ₹ and $)                                                | `topUpPacks`                 |
| How long credits last (rollover, top-ups, trial)                               | `creditValidity`             |

Everything else updates by itself: the cards, "about X ads", price per ad, the calculator, the credits table, the trial texts in the hero / CTA, the landing comparison table ("From ~₹200 / $2.9") and the Agency use-case bullet. Page words and FAQ answers are in `config/landing.ts` (`pricingContent`, `pricingFaq`).

### Showcase gallery

- **`/showcase` page:** masonry gallery (tiles keep their real shape: 9:16, 4:5, 1:1) of every sample ad, with filter chips for **Category**, **Language**, **Format** (aspect ratio) and **Quality** (Standard / HD / Premium). A live counter says "Showing X of Y ads"; if nothing matches there is a "Clear filters" button.
- **Playing:** on a computer, a tile plays (muted) while the mouse is over it or it has keyboard focus; on phones, tiles play (muted) while on screen. Reduced motion = posters only.
- **Player:** clicking a tile opens a modal with the video **with sound and controls**, the hook (in its language), the AI presenter's name, labels, an "AI-generated" note and **Make one like this** → `/signup?template=<id>`. `Esc` or ✕ closes it and focus returns to the tile.
- **Home page:** the "See what brands can make" section shows the **first 8** items (no filters) and a **See all ads** button.

**Adding a showcase ad**

1. Export the ad as MP4 **with sound** (H.264 + AAC) in 9:16, 4:5 or 1:1, plus a poster JPG (`ffmpeg -ss 0.5 -i ad.mp4 -frames:v 1 -q:v 5 ad.jpg`).
2. Name both files after a short id, e.g. `serum-launch-hindi.mp4` / `.jpg`, and put them in `public/showcase/`. Add a **captions file** with the same name, `serum-launch-hindi.vtt` (WebVTT: what is said, with times, in the ad's language): people who can't hear the sound read it in the player (CC button). `npm test` fails while one is missing. The 12 placeholder ads have music only, so their files say "♪ Soft music ♪"; replace them with the real words when you swap in real ads.
3. Add an `item({ id: "serum-launch-hindi", title, hook, presenter, category, language, aspect, tier })` entry to `showcaseItems` in `config/showcase.ts`. TypeScript only accepts categories, languages, aspects and tiers from the lists at the top of the file; add new options there (they appear as filter chips automatically).
4. The first 8 entries are shown on the home page, so keep the best ones at the top.

- Typed placeholder files for Supabase, R2, Redis, email, fal, Prodia, OpenRouter (they throw "Not set up yet" until filled in).

### Design system cheat sheet

**Brand details:** `import { siteConfig } from "@config/site"` → `siteConfig.name`, `.tagline`, `.supportEmail`, `.social`.
Currency: `currencyForCountry("IN")` → `"INR"`, any other country → `"USD"`, unknown → `"INR"`. Prices: `formatPrice(1999, "INR")` → `₹1,999`, `formatPrice(29, "USD")` → `$29`.

**Links:** all marketing links live in `config/site.ts`:

| Key                       | Contains                                                                                                                                             |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `siteConfig.links`        | features, useCases, showcase, pricing, blog, about, contact and the legal pages (terms, privacy, refunds, acceptableUse, aiContentPolicy, grievance) |
| `siteConfig.nav`          | Top navbar links                                                                                                                                     |
| `siteConfig.auth`         | "Log in" (`/login`) and "Start free" (`/signup`)                                                                                                     |
| `siteConfig.useCasePages` | Use-case slugs → short labels (footer, `/use-cases`, sitemap). Content in `config/use-cases.ts`                                                      |
| `siteConfig.footer`       | `product`, `useCases`, `company`, `legal` link lists                                                                                                 |
| `siteConfig.madeIn`       | "Made in India 🇮🇳 for brands everywhere" (flag drawn as SVG)                                                                                         |

To add a navbar link: add it to `links` and `nav` in `config/site.ts`, nothing else.

**Colours** (use these Tailwind classes, never raw hex codes):

| Token                      | Value                             | Example classes                                |
| -------------------------- | --------------------------------- | ---------------------------------------------- |
| background                 | `#07070A`                         | `bg-background`                                |
| surface                    | `#0E0E13`                         | `bg-surface` (cards, panels)                   |
| surface-elevated           | `#16161D`                         | `bg-surface-elevated` (dialogs, menus)         |
| border / strong            | white 8% / 14%                    | `border-border`, `border-border-strong`        |
| foreground                 | `#F4F4F6`                         | `text-foreground`                              |
| muted-foreground           | `#8B8B98`                         | `text-muted-foreground`                        |
| brand-violet               | `#9B6BFF`                         | `text-brand-violet`, `bg-brand-violet/15`      |
| brand-cyan                 | `#22D3EE`                         | `text-brand-cyan`                              |
| success / warning / danger | `#22C55E` / `#F59E0B` / `#F43F5E` | `text-success`, `bg-warning/10`, `text-danger` |

**Special classes:** `bg-brand-gradient` (violet→cyan background), `text-brand-gradient` (gradient text), `glass` (frosted panel), `glow-brand` (violet glow), `card-hover` (a card that lifts under the mouse; needs a border), `card-zoom` (the picture inside a `group card-hover` card), `anchored-[name]` (a bar that stays still during page transitions; every name once per page).

**Fonts:** headings (`h1`–`h4`) use Space Grotesk automatically; body uses Inter. Use `font-heading` to apply the heading font elsewhere.

**Components** (`src/components/ui`): Button, Card, Badge, Input, Textarea, Select, Tabs, Dialog, Tooltip, Toast (`sonner`), Skeleton, Avatar, Progress, Switch, Slider, DropdownMenu, Kbd (key caps: `<Kbd keys={["mod", "K"]} />`).

- Button variants: `default` (primary gradient + glow on hover), `glow`, `secondary`, `outline`, `ghost`, `destructive`, `link`. Sizes: `xs`, `sm`, `default` (40px), `lg`, `icon`…; all at least 44px on touch screens (`touch:` variant, see "Phones, tablets and slow networks").
- Badge variants: `fast`, `hd`, `premium`, `new` (+ `default`, `secondary`, `outline`, `destructive`).
- Show a toast: `import { toast } from "sonner"; toast.success("Ad ready!")`.
- To make a Button act as a link (Base UI): `<Button nativeButton={false} render={<Link href="/pricing" />}>Pricing</Button>`.

**Motion** (`src/components/motion`): `<FadeIn>`, `<StaggerChildren>` + `<StaggerItem>` (pass `as="ol"` / `as="li"` for a numbered list), `<AnimatedGradient />`, `<GlowCursor />`. Hero sections need `className="relative isolate overflow-hidden"`. All respect the visitor's "reduce motion" setting; the glow cursor only runs on devices with a mouse.

- `<PageTransition>` (already inside `PageContainer` and the marketing / sign-in templates), `<Reveal fallback={<MySkeleton />}>` (a `<Suspense>` whose content fades in), `transitionTypes={goDeeper}` on a link that opens one item, `<AnimatedNumber value={credits} />`.
- App pages: `PageTitle`, `SectionHeading`, `SectionLink` and `BackLink` from `src/components/dashboard/page-header.tsx`; round filter buttons use `filterChipClass(active)`. **Sizes:** page title 24 px (30 px from tablets up), section heading 18 px, text 14–16 px.

---

## 7. How to test

**A. See the site while developing (use this most of the time)**

1. Open a terminal in the project folder (VS Code: `Terminal → New Terminal`).
2. Run `npm run dev` and wait for `✓ Ready`.
3. Open http://localhost:3000.
4. You should see **"YourBrand — setup works"** in white, centred on a dark background.
5. Phone view: press `F12`, click the phone/tablet icon (or `Ctrl + Shift + M`), pick e.g. "iPhone 12 Pro". The heading stays centred and gets smaller.
6. Stop the server with `Ctrl + C` in the terminal.

**Marketing layout (navbar + footer)**

1. With `npm run dev` running, open http://localhost:3000.
2. Navbar: logo on the left, 5 links in the middle, "Log in" and gradient "Start free" on the right.
3. Scroll down a little: the navbar turns darker/more solid with a thin border and shadow. Scroll back to the top: it becomes see-through again.
4. Scroll to the bottom: footer with Product / Use cases / Company / Legal columns, 4 social icons, "© 2026 YourBrand", and "Made in India [flag] for brands everywhere".
5. Keyboard: reload, press `Tab` once — a "Skip to content" button appears top-left. Keep pressing `Tab`: every link shows a violet focus ring.
6. Phone view (`F12` → `Ctrl + Shift + M`, pick a phone): links are replaced by a ☰ button. Tap it: a full-screen menu opens and the links slide in one by one. Tap ✕, press `Esc`, or tap a link to close it.
7. Clicking most links shows the 404 page for now — those pages are built in later prompts.

**Landing hero**

1. With `npm run dev` running, open http://localhost:3000.
2. Words, buttons and the phone wall fade/slide in when the page loads.
3. The three columns of phones scroll slowly upward, each at a different speed, and the videos play (muted). Click the round ⏸ button at the bottom-right of the wall: everything stops. Click ▶ to resume.
4. Type `hello` in the link box and press **Generate my ad**: a red message asks for a valid link. Type `myshop.in/products/serum` and press it again: you land on `/signup?url=https%3A%2F%2Fmyshop.in%2Fproducts%2Fserum` (404 for now — the signup page comes later).
5. Phone view (`F12` → `Ctrl + Shift + M`): text, form and stats come first; scroll down to see the phone wall. Nothing scrolls sideways.
6. Reduced motion (DevTools `Ctrl + Shift + P` → "Emulate CSS prefers-reduced-motion: reduce" → reload): the wall stands still and shows poster images only, no pause button.
7. Speed check: DevTools → Network tab → filter "media". Only the videos visible on screen are downloaded.

**How it works + demo**

1. On http://localhost:3000 scroll down below the hero (or open http://localhost:3000/#how-it-works). The 4 step cards appear one after another.
2. In the **Try the flow** card click **See it work** and watch: link types itself → product card → 3 hooks one by one → hook 2 gets a ✓ → presenter "Meera" gets a ring → phone shows a progress bar → sample video plays. Takes about 10 seconds.
3. Click **Replay**: it starts again from the beginning.
4. Phone view (`F12` → `Ctrl + Shift + M`): the phone mockup is below the steps; when rendering starts the page scrolls down to it by itself.
5. Reduced motion (see the hero steps above): clicking **See it work** shows the finished result at once, with a still poster instead of the video.
6. DevTools → Network tab: clicking the button makes no API requests (only the sample video file loads at the end).

**Features, use cases, languages, compare, CTA**

1. Open http://localhost:3000/#features. Cards appear one after another; hover a card on a computer: it lifts, glows and its icon tilts. The voice waveform bars move.
2. Open http://localhost:3000/#use-cases. Click each tab (or focus a tab and use ← →): the video, title, pitch and 3 benefits change.
3. Open http://localhost:3000/#languages. Click **हिंदी**, **English**, **Hinglish**: the phone video label and the caption (on the phone and in the card) change each time.
4. Open http://localhost:3000/#compare. Check the four rows and the footnote. On a phone (`F12` → `Ctrl + Shift + M`) swipe the table sideways.
5. Scroll to the gradient band at the bottom: **Start free** goes to `/signup`, **See pricing** to `/pricing` (both 404 until those pages are built).
6. Phone view: tabs wrap onto two rows, the language buttons sit above the phone, nothing scrolls sideways except the table.
7. Reduced motion (DevTools `Ctrl + Shift + P` → "Emulate CSS prefers-reduced-motion: reduce" → reload): videos show posters only, waveform and CTA light spots stand still.

**Showcase**

1. Open http://localhost:3000/showcase. "Showcase" is highlighted in the navbar.
2. Hover a tile with the mouse: it plays muted and zooms slightly; move away: it pauses. (Use `Tab` to move between tiles: the focused tile plays too.)
3. Click **Hindi**: "Showing 3 of 12 ads". Add **Festival**: 1 ad. Click **Gadgets**: "No ads match" + **Clear filters**.
4. Click any tile: the player opens and the video plays **with sound** (placeholder = a soft chord). Check the hook, presenter and labels. **Make one like this** goes to `/signup?template=…` (404 until sign-up exists). Press `Esc`: it closes.
5. Phone view (`F12` → `Ctrl + Shift + M`, pick a phone, reload): 2 columns, tiles play by themselves when on screen, filters scroll sideways, the player's button stays pinned at the bottom.
6. Home page: scroll to "See what brands can make": 8 ads, **See all ads** → `/showcase`.

**SEO, use cases and blog**

1. Open http://localhost:3000/sitemap.xml — a list of every page (with `localhost:3000` addresses locally) — and http://localhost:3000/robots.txt.
2. Open http://localhost:3000/opengraph-image to see the default share image. On a use-case page, right-click → **View page source**, search for `og:image` and open that address: the image shows that page's headline.
3. In the page source, search for `application/ld+json` to see the structured data (home: Organization + SoftwareApplication; `/pricing`: FAQPage).
4. The browser tab shows the gradient play icon.
5. Open http://localhost:3000/use-cases → click a card. Check the headline, sample ads (click one to play with sound), benefits, FAQ (opens / closes), the bottom call to action and "More use cases". The footer "Use cases" column links to all 7.
6. Open http://localhost:3000/blog → click a post. Headings, lists, quotes and links are styled; "All posts" goes back.
7. After going live: paste a page URL into Google's [Rich Results Test](https://search.google.com/test/rich-results) and a share-preview checker (e.g. the LinkedIn Post Inspector) to confirm the structured data and images.

**About, Contact and legal pages**

1. Open http://localhost:3000/about: story, three value cards, "How we use AI responsibly", two buttons.
2. Open http://localhost:3000/contact and press **Send message** with everything empty: red messages appear under name, email, topic and message, and the cursor jumps to "Your name".
3. Type a name, then `priya@brand` as email: the email error stays until you finish it (`priya@brand.com`). Pick a topic, write at least 20 characters (watch the counter), press **Send message**: the button says "Sending…", then "Thanks — message received" appears. **Send another message** brings back an empty form.
   - Sign in as an admin and open http://localhost:3000/admin/messages: the message is there under **To answer**. **Done** moves it to **Done** (logged in the audit log). With `ADMIN_EMAIL` and `RESEND_API_KEY` in `.env.local`, the email arrives too; press Reply to answer the visitor.
   - Send 4 messages from the same email address within an hour: the 4th says "You've sent us several messages already…".
4. Scroll to the footer → Legal: every link opens its page (Terms, Privacy, Refund Policy, Acceptable Use, AI Content Policy, Grievance Officer).
5. On a legal page, click a heading in "On this page": it jumps to that section without hiding under the navbar. On a phone-size window, "On this page" is a foldable box.
6. Email addresses in the text (e.g. on /terms) open your mail app.
7. `/grievance` shows the officer's contact card — with [placeholders] until you fill in `config/company.ts`.

**Pricing**

1. Open http://localhost:3000/pricing. "Pricing" is highlighted in the navbar; ₹ INR is selected (no Vercel header on your computer = India default).
2. Growth has the "Most popular" badge and a glowing border. Starter says "About 10 standard ads", Growth 27, Agency 60.
3. Click **$ USD**: prices change to $29 / $79 / $149. The "Yearly — coming soon" switch can't be turned on.
4. **Choose Growth** goes to `/signup?plan=growth` (404 until sign-up exists).
5. Calculator: drag the slider (or click its knob and use ← → / Home / End). At 15 standard ads it recommends Growth (3,000 of 5,500 credits). Choose **Premium** in "Ad quality" and slide to 20+: it says it's more than the biggest plan and offers **Contact us**.
6. FAQ: click a question to open it, click again to close.
7. Pretend to be a US visitor (optional, Git Bash): `curl -s -H "x-vercel-ip-country: US" http://localhost:3000/pricing | grep -o '\$29' | head -1` prints `$29`; without the header you get rupees.
8. Home page: scroll to "Plans that grow with your ads" → same cards + link to `/pricing`.

**Design system review page**

1. With `npm run dev` running, open http://localhost:3000/design.
2. Check: hero with moving violet/cyan glow; move your mouse over it and a soft light follows the cursor.
3. Scroll through: colours, typography, buttons (hover the gradient button: it glows), badges, glass cards, form controls, tabs.
4. Click **Open dialog**, **Ad actions** (menu), hover the **ⓘ** icon (tooltip), click **Success toast** / **Error toast** (message pops up at the bottom).
5. Scroll to **Motion**: the line and three cards fade in one after another.
6. Phone view (`F12` → `Ctrl + Shift + M`): everything stacks into one column, buttons are full-width in the hero.
7. Reduced motion test: DevTools → `Ctrl + Shift + P` → type "reduced motion" → "Emulate CSS prefers-reduced-motion: reduce" → reload. The glow blobs stop moving and the cursor glow is off.

**Environment variables check**

1. Fill in some keys in `.env.local` (see the table in section 5).
2. Run `npm run env:check`. Each line says `OK` or `PROBLEM` with the reason (e.g. "it is missing", "should start with re_").
3. When every line says `OK`, it prints "All environment variables look good."

**B. Check the production build (what Vercel will run)**

1. Stop `npm run dev` if it is running.
2. Run `npm run build`. It must end with a route table (`┌ ○ /` … `└ ○ /design`) and no red errors.
3. Run `npm run start` and open http://localhost:3000. This is the fast, optimised version.
4. Stop with `Ctrl + C`.

**C. Code health checks** (all should finish with no errors)

```bash
npm run lint
npm run typecheck
npm run format:check
```

**Sign-in and onboarding (after "Sign-in setup" in section 4)**

1. Open http://localhost:3000/app while signed out → you land on `/login?next=/app`.
2. Open http://localhost:3000/signup?url=myshop.in/serum&plan=growth → the box shows "Your first ad will use myshop.in" and "Growth plan chosen".
3. Type your email → **Email me a code** → open the email → type the 6 digits (or paste them) → you land on **Set up your workspace**, step 1 of 3.
4. Click **Continue** with empty fields → red messages appear under each field. Fill in name, brand and role → Continue → pick country (try "United States": the note switches to "$ USD") and a category → Continue → try **Create my workspace** without ticking the boxes (messages), then tick both → you land on `/app?url=…&plan=growth` with **600 credits** and your product link.
5. Supabase dashboard → Table Editor: `workspaces` has your brand, `workspace_members` says `owner`, `credit_ledger` has one `trial` row of 600, `declarations` has 2 rows.
6. Open http://localhost:3000/login while signed in → you go straight to `/app`. Click **Sign out** → home page; `/app` sends you to login again.
7. Google (after steps B and C): **Continue with Google** → pick your account → onboarding (first time) or `/app`.
8. Phone view (F12 → device toolbar): the video panel is hidden, the form fills the screen.

**App shell and dashboard (signed in, after onboarding)**

1. Open http://localhost:3000/app on a computer. Left: the sidebar with **Create ad** in the gradient. Top: your brand name, the credits pill (600 on a new account), **Buy credits**, a bell and your initials.
2. Home: "Good morning/afternoon/evening, <your first name>", the **Get set up** checklist (0 of 3), the product-link box, "No ads yet", the credits chart ("No credits used yet") and 4 ad templates for right now (in December: Christmas sale and Wedding season with a "Trending" badge, then New launch and Limited stock).
3. Type `myshop.in/serum` in the link box → **Create ad** → you're on `/app/create` with the link filled in. Try a nonsense link → a red message.
4. Click each sidebar item: every page opens with a title and an empty state (or your data). **Templates** shows 15 cards; click **Use template** → Create ad shows that template. **Billing & credits** lists your 600 trial credits.
5. Click **Collapse** (bottom of the sidebar) → only icons; hover one → its name. Reload → still collapsed. Click the expand icon to undo.
6. **Live credits:** keep `/app` open. In Supabase → SQL Editor run (use your workspace id from the `workspaces` table): `insert into credit_ledger (workspace_id, amount, type, note) values ('<workspace-id>', 100, 'grant', 'Test bonus');` → within a second the pill counts up by 100 without reloading. (Billing → Credit history shows "Test bonus".)
7. Click the brand name at the top → the workspace list (only one for now) with a tick on the current one. Bell → "You're all caught up". Your initials → Settings, Billing & credits, Help & support, Sign out.
8. Phone view (F12 → device toolbar, e.g. iPhone 12 Pro): no sidebar; a tab bar at the bottom (Create ad, My ads, Products, Presenters, More). **More** opens a sheet with the other 5. Nothing should scroll sideways.

**Credit system**

1. In a terminal: `npm test` → "Test Files 2 passed, Tests 26 passed".
2. `npm run db:test` → after a few seconds the output ends with `"all_credit_tests_passed": 45`. (It creates a test workspace, reserves, commits, refunds and grants credits, checks every rule, then undoes everything — nothing stays in your database.)
3. Supabase → Table Editor → `models`: 4 rows (flashtalk 200, kling-avatar-v2-standard 400, kling-avatar-v2-pro 1000, kling-lipsync 50; hooks 50).
4. Supabase → Database → Functions: `get_balance`, `has_trial_only`, `reserve_credits`, `commit_credits`, `refund_credits`, `grant_credits`.
5. Optional, by hand in SQL Editor (use your workspace id from `workspaces`): `select * from grant_credits('<workspace-id>', 100, 'grant', 'Test bonus');` → returns the new balance, and the credits pill in `/app` counts up live. Remove it again with `-100` and a note.

**Job system**

1. `npm test` → the job tests pass (create, refund when the provider refuses, webhook twice = one finish, Prodia sync, stuck jobs, routes refuse bad tokens / signatures / missing cron secret). `npm run db:test` → `all_job_tests_passed: 25` (finish exactly once, refund once, late webhooks change nothing).
2. Cron route: `npm run dev`, then `curl -i http://localhost:3000/api/cron/sync-jobs` → 401. With the secret from `.env.local`: `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/sync-jobs` → `{"checked":0,"finished":0,…}` (no jobs yet).
3. Webhook routes: `curl -i -X POST "http://localhost:3000/api/webhooks/fal?job=x&token=x"` → 401 "Invalid job token."
4. Real AI jobs (with fal keys, R2 and a tunnel — see "Webhooks on your computer") are tested end-to-end with the Generate API in the next prompts: the job's status in the browser goes `queued → running → succeeded` by itself, credits drop when it succeeds, and come back if it fails.

**Brand kit editor**

1. `npm test` → brand-kit tests pass (actions, palette, end-card colours, form rules). `npm run db:test` → `all_brand_kit_tests_passed: 14`.
2. `npm run dev`, sign in, open **Brand kit** in the sidebar (on a phone: **More → Brand kit**). With no kits yet: "Set up your brand kit" → **Create your brand kit**. The editor opens with your workspace name, a star chip and two phones on top (phone) or on the right (computer).
3. Change the colours, font, tone, CTA and end-card style: both phones change at once. Pick **Custom…** and type a button text. Type `glowlabs.in` and `@glowlabs`: they appear on the end card.
4. Type `yellow` in a colour box or `glow labs!` as Instagram and press **Save changes** → red messages under those fields, nothing saved. Fix them → **Save changes** → "Brand kit saved." Reload the page: everything is still there.
5. Change something and try to close the tab → the browser asks if you want to leave.
6. With R2 set up: upload a colourful PNG as **Logo for light backgrounds** → it shows on the light / bold end cards, and (on a new kit) the three colours change to the logo's colours with an **Undo** button in the toast. Upload a white logo as **Logo for dark backgrounds** → it shows on the Minimal dark end card. **Remove this logo** takes it off.
7. **New brand kit** → a second chip "Brand kit 2" opens. **Make default** on it → the star moves. **Delete** → confirm → you are back on the first kit, which is the default again.
8. Phone check (F12 → phone icon): sections stack, choice cards are 2 per row, the Save bar stays above the tab bar.

**Product import**

1. `npm test` → the product tests pass (safe fetch against a little local server: redirects, 3 MB, zip bomb, time limit, blocked addresses; address rules incl. NAT64; extraction from Shopify / WooCommerce / Flipkart / Amazon / OpenGraph samples; photo copying; summary; form rules; actions). `npm run db:test` → `all_product_tests_passed: 13`.
2. `npm run dev`, sign in, open **Products**. With no products: "No products yet" → **Add your first product**.
3. **Paste link** with a Shopify product page (any `…/products/<name>` link of a Shopify store, e.g. your own) → **Import product** → "Importing…" (up to ~30 s) → the product page opens with name, price, brand, description, up to 8 photos (needs R2) and benefits / target customer / pain points (needs `OPENROUTER_API_KEY`).
4. Try a WooCommerce product page and a Flipkart / Amazon.in product link. Amazon and Flipkart often block automatic readers: then the dialog switches to **Upload manually** with a short reason and the link filled in. (Amazon pages that do load usually show no price: type it in.)
5. Safety: paste `http://localhost:3000` or `http://169.254.169.254/latest/meta-data/` → the manual tab opens with "That link doesn't point to a public website." Nothing is read.
6. **Upload manually**: leave the name empty → "Give the product a name." Type a name, price `1299`, upload 2 photos (needs R2), take one off the list with ✕ → **Save product** → the product opens with the one remaining photo.
7. On the product page: untick a photo, move another one first (it becomes **Main photo**), change a benefit, add a pain point → **Save changes** → "Product saved." Reload: the unticked photo is gone, the order and texts are kept. Type `₹99` as the price → red message, nothing saved.
8. **Delete** → confirm → back on the list without it.
9. Phone check (F12 → phone icon): the dialog fits the screen and scrolls, photos are 2 per row, the Save bar stays above the tab bar.

**Voices**

1. `npm test` → the voice tests pass (catalog: every language × gender, unique per language, right language boost; sample lines: Hindi in Devanagari, Hinglish in Roman; plan and cost; speed limits; `synthesize()` with fake fal + R2; `runFal`; speaking time at 1.1×). `npm run db:test` → `all_voice_tests_passed: 10`.
2. `npm run voices:seed -- --dry-run` → 15 voices, 2,367 characters, about $0.15. Nothing is spent.
3. With `FAL_KEY` and R2 set up: `npm run voices:seed` → type `yes` → "✔ English_Upbeat_Woman/english: 8.9 s sample saved" … (under a minute).
4. Listen to each sample: Supabase → Table Editor → `voices` → copy `preview_audio_key` and open `<R2 public address>/<key>`. Check especially the Indian English and Hinglish ones. Remake one with `--only=hindi_male_1_v2 --force`; hide one with `--only=<id> --unpublish`.
5. `npm run voices:seed -- --publish` → "Published: 15 voice(s)".
6. `npm run dev` → **Create ad** → step 4 **Voice & language**: only the chosen language's voices. Filter **Male**; press ▶ → the sample plays; press another ▶ → the first stops. Pick one.
7. Move **Speed** to 1.15× while a sample plays → it speeds up. Back on step 2 the "About … s of 20 s" bar has dropped; at 0.9× it rises.
8. Before seeding, the Voice section says "Voices are on their way".

**AI presenter library**

1. `npm test` → the presenter tests pass (roster: 40, mix, ages, settings, tags; prompts incl. the no-celebrity line; plan and cost; filters; favourites). `npm run db:test` → `all_presenter_tests_passed: 18`.
2. `npm run presenters:generate -- --dry-run` → the plan (40 portraits, $1.60) and all 40 prompts. Nothing is spent. Add `--videos` → $4.83.
3. Make 2 first to check quality (needs `FAL_KEY` with a few dollars of fal balance, and the R2 setup): `npm run presenters:generate -- --only=meera,kenji --videos` → it shows about $0.24 → type `yes` → "✔ meera: portrait saved", "✔ meera: idle clip saved" … (about 1–3 minutes).
4. Supabase → Table Editor → `presenters`: 2 rows, `enabled` = false. Open `<R2 public address>/<source_image_key>` in the browser and look at the face: invented-looking, 9:16, facing the camera, mouth closed. If one is bad: `npm run presenters:generate -- --only=meera --force`.
5. `npm run presenters:generate -- --only=meera,kenji --publish` → "Published: 2 presenter(s)". Then make the rest: `npm run presenters:generate -- --videos`, check them, `npm run presenters:generate -- --publish`.
6. `npm run dev` → **Presenters**: the cards show portraits with an **AI** label. Hover one on a computer → it starts moving; move away → it stops. On a phone (F12 → phone icon), tap ▶.
7. Filters: Gender **Women** + Region **Global** → only global women, "… of 40 presenters". Language **Hindi** → only Indian presenters. **Clear filters**.
8. Tap ♥ on two presenters → **Favourites** → only those two. Reload: still favourites. Sign in as another user: their favourites are empty.
9. Before generating, the page shows "The presenter library is on its way".

**Script engine (wizard step 2)**

1. `npm test` → the script tests pass (`script-timing.test.ts`: word counts incl. Hindi and prices, seconds, warnings, word targets; `scripts.test.ts` with fake OpenRouter answers: 5 hooks in the planned styles, Hindi / Hinglish instructions, one rewrite when flagged, reasons kept when still flagged, retry on a wrong number of hooks, new single hook; `create/actions.test.ts`: your workspace's product and brand kit, bad settings refused, plain error messages).
2. Put `OPENROUTER_API_KEY` in `.env.local` (openrouter.ai/settings/keys, add a few dollars of credit) and restart `npm run dev`. Without it, **Write scripts** shows "The script writer isn't set up yet…".
3. Sign in, open a product → **Create an ad** → `/app/create` with that product picked → **Next** to the Script step.
4. Pick **Hinglish**, **20 s**, 3 hook styles → **Write scripts** → after a few seconds: 5 hook cards (styles in turn), a body and a CTA, all in Roman letters. Switch to **Hindi** → a yellow note says the script is in Hinglish → **Write new scripts** → Devanagari.
5. Choose **3** under "How many hook variations?" → hooks 1–3 are ticked ("Main ad", "Variation 2", "Variation 3"). **Make main** on hook 3 → it becomes the main ad and the bottom bar's total changes. Add sentences to the body: the bar turns yellow with "… s too long for a 20-second ad".
6. **New hook** on one card → only that card changes, same style.
7. Pick **Offer & urgency**, type "Flat 20% off till Sunday" → the hooks use that offer and invent no other. Open `/app/create?template=diwali-sale` → **Festival offer** is ticked with "Diwali" picked.
8. Rules check: put "Cures acne in 7 days, guaranteed" in a product's description → write scripts → no medical claim in the result (or the yellow "may break our content rules" box).

**Create-ad wizard**

1. `npm test` → `ad-draft.test.ts` (defaults, repairs, what each step needs, the price order), `presenter-recommend.test.ts` (categories, 3 picks, language, women + men), `draft-actions.test.ts` (save, price, trial forced to Standard + watermark, back to the right step, content rules, balance, double click). `npm run db:test` → `all_ad_draft_tests_passed: 9`.
2. `npm run dev`, sign in, **Create ad**. The progress bar shows 7 steps; step buttons further on are greyed out until the earlier steps are done. Press **Script** without a product → "Pick a product, or add one."
3. Pick a product → "Draft saved" appears and the address becomes `/app/create?draft=…`. Reload: you are on the same step with the same choices.
4. Go through the steps (needs `OPENROUTER_API_KEY` for the script; presenters and voices only appear once generated / seeded and published — until then step 3 and 4 say "on its way"). On step 3 the 3 recommended presenters fit the product (e.g. a food product → kitchen presenters). On step 5 pick HD: its price appears on the card; on a free-trial workspace HD and Premium are locked with "Paid plans only".
5. Step 7: the summary and the price (e.g. Standard with 3 hooks: 200 + 2 × 50 = 300 credits), your balance and the balance after. **Edit** on a row jumps to that step. Change the tier → the price updates.
6. Open `/app/create` again (no `?draft`) → **Continue a draft** shows the draft with its step; the bin icon deletes it.
7. **Generate** → `/app/ads/<id>` with one card per hook, "Queued", "Live updates on". In Supabase → Table Editor → `ad_variants`, change one row's `status` to `rendering` → the card moves on by itself. **My ads** shows the cards; clicking one opens the same page. Opening the old `?draft=` link now also opens the status page.
8. Phone check (F12 → phone icon): step numbers only, Back / Next stays above the tab bar, the timing bar of the script sits above it, cards stack.

**Ad orchestrator + live timeline**

1. `npm test` → `ad-plan.test.ts` (steps, body once, credit split adds up, timeline, time left), `generation-inputs.test.ts` (what fal models get), `orchestrator.test.ts` (presenter clip sent with the voice's audio, cancelled when its voice failed + "Needs retry", one render task per format once, Retry makes only failed parts, failed assembly back to the queue), `jobs.test.ts` (prepare + send once), `actions.test.ts` (Retry button). `npm run db:test` → `all_ad_generation_tests_passed: 12`.
2. **Without API keys** (no AI runs): Generate an ad → the status page shows each ad with Voice / Presenter / B-roll / Assembly. In Supabase → Table Editor → `jobs`, find the project's rows (`ad_project_id`): change a `body:voice` row's `status` to `failed` → after the next cron run (or any webhook) the ads show **Needs retry** and the presenter row is cancelled. Check **Billing** → the failed parts were refunded.
3. **With `FAL_KEY`, R2, `OPENROUTER_API_KEY` and a webhook tunnel** (section 4): Generate a Standard or HD ad with 2 hooks → Voice turns ✓ within a minute, then Presenter and B-roll spin, and "About N min left" counts down. In `jobs` there is one `body:avatar` for both ads and one `hook:<id>:avatar` per ad. When every part is ✓, Assembly shows "waiting" and `render_tasks` has one row per format (the worker that renders them is a later prompt).
4. **Retry:** while an ad shows **Needs retry**, press **Retry** → only the failed rows get new `jobs` rows (new credits held); the ad goes back to generating. With too few credits you see "You don't have enough credits…" and **Get credits**.
5. Phone check: the timeline and the Retry button fit one column.

**Render worker**

1. `npm run worker:test` (43 tests: timeline, captions, caption styles, overlays, FFmpeg commands, assets), `npm run worker:typecheck`, and `npm test` in the project (callback route + `renders.ts`). `npm run db:test` → `all_render_worker_tests_passed: 24`.
2. **Sample render, no keys** (needs FFmpeg: `ffmpeg -version`): `npm run worker:sample` → `worker/out/sample-9x16.mp4`, `sample-4x5.mp4`, `sample-1x1.mp4` + JPGs (about 2 minutes). Play them: captions in the lower middle (above the Reels safe zone), yellow box = corner logo, at ~4 s a full-screen cutaway, at ~8 s a picture-in-picture box top right, the watermark and "AI-generated" near the top (below the top 14%), the last 2.5 s a purple-blue end card with "Shop now", the website and Instagram. `npm run worker:sample -- --hindi` → Hindi captions with correctly joined letters.
3. **Real run** (needs `FAL_KEY`, R2, `OPENROUTER_API_KEY`, the tunnel): fill `worker/.env`, start the app, then `cd worker && npm run dev`. Generate an ad; when its steps are ✓, the worker log shows `Claimed … Done`, the status page's Assembly turns ✓ and the ad is **Ready**; R2 has `workspaces/<id>/renders/<ad>/ad-9x16.mp4`. In Supabase `render_tasks`: `status succeeded`, `output_key`, `poster_key`; in `ad_variants`: `thumbnail_key` and `ai_label_embedded = true`.
4. **Retries:** stop the worker mid-render with Ctrl+C → the task is `queued` again. Delete a voice file from R2 and run → `Failed: Missing file…`, retried twice, then the ad shows Needs retry.

**Polish: movement, feedback, keyboard**

1. `/app` → press **Ctrl + K** (⌘ K on a Mac) → type `serum` (or one of your product names) → your ads and products appear; ↓ and **Enter** open one. Type `diwali` → the Diwali template. Type `add` + Enter → Products opens with the "Add a product" window. On a phone: **More → Search**.
2. Click through the sidebar → pages fade in, the sidebar stays still. Open an ad, then **← All ads** → it slides back. Reload a page → the grey placeholder has the shape of the page.
3. Open an ad → **Rename** → the new name shows at once, then "Ad renamed.". Now switch the internet off (browser DevTools → Network → Offline) and rename again → the old name comes back with a red message.
4. **Delete** a finished or failed ad → you are back in My ads at once, the ad is gone, then "deleted". Try it with an ad that is still being made → it comes back and says why. The same works for products, gallery images and brand kits.
5. `/app/presenters` → click a few hearts → each one pops, one message.
6. `/app/create` → press **?** → the shortcut list. Close it, pick a product, press **N**, **B**, **2**. Press **6** on an empty ad → "Finish “Product” first". **Ctrl + S** → "Draft saved.". Type `n` in a text field → it only types.
7. **Counting credits:** open `/app` in one window and give your workspace bonus credits at `/admin/billing` in another → the number in the top bar counts up.
8. **Confetti:** in a new workspace, wait until the first ad is ready (with its page open or not). To see it again: DevTools → Application → Local storage → delete the `first-ad-celebrated:…` entry and reload (it only shows while no other ad has finished). Or press **Confetti** at `/design` → "Micro-interactions".
9. **Reduced motion:** Windows: Settings → Ease of Access → Display → "Show animations" off (or DevTools → Rendering → "prefers-reduced-motion: reduce") → nothing slides, counts or spins, no confetti; messages still appear.

**Phones, tablets, slow networks**

In Chrome on your computer: press **F12**, then the phone icon (**Ctrl + Shift + M**), pick "Responsive" and type the width: 360, 390, then 768. Reload after changing it. Or open the site on your phone.

1. `/`, `/showcase`, `/app`, `/app/ads`, `/app/products`, `/app/billing` at each width → no sideways scrolling; all buttons are easy to hit with a thumb.
2. `/showcase` at 390 → scroll slowly: only one video moves at a time; the others show their picture.
3. Open an ad → **Rename**, and **Delete** → a sheet comes up from the bottom, its buttons are at the bottom. Type in it on a real phone → the sheet sits above the keyboard.
4. `/app/create` → go through the 7 steps and scroll each one: Back / next stay above the tab bar. On Review with something missing, the bar says what.
5. DevTools → **Network** → "No throttling" → **3G** → tap a link in the tab bar → the thin line runs at the top until the page is there. Play a video → "Loading video…".
6. Network → **Offline** → "You're offline…" in `/app`; back to "No throttling" → "You're back online.".

**Error tracking and analytics (Sentry, PostHog, cookie banner)**

Needs `NEXT_PUBLIC_POSTHOG_KEY` (and `NEXT_PUBLIC_SENTRY_DSN` for errors) in `.env.local`; restart `npm run dev` after adding them.

1. Open the site in a **private window** → the cookie banner appears at the bottom. On a phone-sized window (F12 → device toolbar, 360 px) both buttons are full width and nothing scrolls sideways.
2. Click **Only necessary** → toast "Analytics off.", banner gone. F12 → Network → filter `posthog`: nothing loads. Reload: no banner.
3. Scroll to the footer → **Cookie settings** → the banner is back → **Accept analytics** → toast. Network now shows `posthog-js` and requests to `…i.posthog.com/e/`. PostHog → **Activity** (or "Live events") → your `$pageview` appears within a minute. Its URL keeps `utm_source` but loses everything else after `?`.
4. Sign up with a new email → finish onboarding → PostHog → Activity: `signup` and `onboarding_complete`, with your user id as the person (not your email).
5. Import a product, write scripts, press Generate → `product_imported`, `script_generated`, `ad_generate_clicked` (tier, variations, credits). When the ad is ready: `ad_ready` with `render_seconds`.
6. Download a video, make a share link, open `/app/billing` and click a plan's buy button → `download`, `share`, `upgrade_clicked`. Start a draft from `/app/templates` → `template_used`. Record a payment for yourself at `/admin/billing` → `payment_completed`.
7. Settings → **Cookie settings** → **Only necessary** → do something (e.g. download) → no new event in PostHog. F12 → Application → Cookies: only `analytics_consent=denied`, no `ph_…` cookie.
8. Sentry: open F12 → Console and type `setTimeout(() => { throw new Error("Sentry test from the browser") })` → Sentry → **Issues** shows it within a minute, with no IP address and no user. A server error: any page that fails (e.g. stop Supabase) shows in Sentry too.
9. Source maps (on Vercel, with `SENTRY_AUTH_TOKEN` set): the build log says the source maps were uploaded; a browser error in Sentry shows our TypeScript file and line, not `chunk-xyz.js`.
10. Worker: with `SENTRY_DSN` set in `worker/.env`, a task that fails (e.g. a render with a missing file) appears in Sentry with the tags `service: render-worker`, `stage: task`, `kind`, `format`.

Unit tests: `npm test` (`src/lib/scrub.test.ts`, `consent.test.ts`, `analytics-url.test.ts`, `src/server/analytics.test.ts`, `notifications.test.ts`); database: `npm run db:test` (`supabase/tests/analytics.test.sql`).

**Speed and accessibility (Lighthouse)**

Always measure the **production build**, never `npm run dev` (dev mode is much slower on purpose).

1. `npm run build`, then `npm start` → http://localhost:3000.
2. Open Chrome in an **incognito window** (extensions slow pages down and change scores), go to http://localhost:3000, press **F12** → the **Lighthouse** tab → Mode "Navigation", Device **Mobile**, all four categories → **Analyze page load**. Do it 3 times and take the middle score: it moves by ±5–10 from run to run.
3. Or from a terminal: `npx lighthouse http://localhost:3000 --view` (mobile) and `npx lighthouse http://localhost:3000 --preset=desktop --view`.
4. After deploying: https://pagespeed.web.dev → paste the live address. This runs on Google's computers, so it doesn't depend on your laptop, and it also shows real visitors' numbers once the site has traffic. **This is the score that counts.**
5. If Lighthouse says "The tested device appears to have a slower CPU than Lighthouse expects", the Performance score is too low: it slows your already slow computer down 4× more, as if it were a cheap phone. Read Accessibility / Best Practices / SEO normally and take Performance from PageSpeed Insights.
6. Expected on `/`: Accessibility 100, Best Practices 100, SEO 100. Performance: see "Speed and accessibility" in section 6.
7. Keyboard: on `/`, press **Tab** repeatedly from the top → a visible ring moves through the skip link, menu, link box, buttons, showcase tiles, tabs and footer in reading order; **Enter** on a showcase tile opens the player, **Esc** closes it and the ring returns to the tile.
8. `/showcase` → open a tile → captions show at the bottom of the video ("♪ Soft music ♪" for the placeholders); switch them off and on with the player's **CC** button (on a narrow player: **⋮** → Captions).
9. Bundle size: `npx next analyze` opens a page that shows which code each page downloads.

**Admin panel**

1. Put your sign-in email in `ADMIN_EMAILS` in `.env.local` (several: separate with commas) and restart `npm run dev`. Open `/admin` → the menu and the overview (numbers, three charts, failure rate per model). Sign in with another account → `/admin` says "page not found".
2. Hover a chart bar → that day's numbers; open "Show as table".
3. `/admin/users` → newest people; search an email → the person → their workspace → credit history; give **+50** bonus credits with a note → toast + new row; `/admin/audit` → "Credits changed by an admin" with your email.
4. Suspend a test account (not yours) → sign in with it → "This account is suspended…"; if it was already signed in, any `/app` page shows "Your account is suspended". Lift the suspension → it works again.
5. Make an ad, then `/admin/jobs` → its jobs with cost; open one → input / output. Filter **Failed** → open one → **Retry the ad**. On a finished job → **Refund its credits** with a note → the workspace's credit history shows it; a second refund says "already given back".
6. `/admin/models` → change a badge → Save → toast; `/admin/audit` shows "Model changed" with the values before and after; change it back. Try switching off the Standard presenter → "The standard tier uses this model…". Then `npm run db:seed-models` → it lists any difference and stops.
7. Report a shared ad from its `/v/…` page → `/admin/reports` → **Turn the link off** (the page now says not found) → **Resolve** with a note. Tab **Blocked content** lists blocked texts.
8. `npm test` and `npm run db:test` → `all_admin_tests_passed: 18`.

**Emails**

1. Put your Resend key in `RESEND_API_KEY` and, while `EMAIL_FROM` is empty, use your Resend account's own email as `ADMIN_EMAIL` and to sign in (Resend's test sender delivers only to you). Restart `npm run dev`.
2. `/admin/emails` (signed in as `ADMIN_EMAIL`): click through the 6 templates (dark, brand mark, button, footer) and **Send me a test** on each → they arrive within seconds. Check them on your phone too.
3. Sign up with a new account (your Resend email) → after onboarding the **Welcome** email arrives (with "3 free ads"). `/admin/emails` → Latest emails: `welcome · sent · 1 try`.
4. Make an ad → when every version has finished, **Your ad is ready** arrives with the poster; the button opens the ad.
5. `/admin/billing` → record a plan payment for your workspace → **Your plan is active**.
6. Give a negative bonus so the next ad takes you under 200, make an image set → **You're running low on credits** (only once that week).
7. `/app/settings` → **Email preferences**: switch "Ad updates" off → "Email preferences saved"; reload: still off. In a low-credit email press **Unsubscribe** → the page → **Unsubscribe** → "Done"; Settings now shows "Low credits" off.
8. Monthly summary by hand (only on days 1–3 of a month): `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/emails` → `{"summaries":{…},"emails":{"sent":…}}`. On other days it just sends waiting emails.
9. Without `RESEND_API_KEY` everything still works: emails show as `skipped` in `/admin/emails`.
10. `npm run db:test` → `all_email_tests_passed: 26`.

**Billing**

1. `npm run dev`, sign in → `/app/billing`: your balance, "Free trial" with 14 days, the 3 plans and 3 top-up packs in your workspace's currency, the credit history and "No invoices yet".
2. Click **Upgrade** on Growth → the "Payments coming soon" box with **Email us** (and **Chat on WhatsApp** once `whatsappNumber` is set in `config/site.ts`); the email opens with the request written out.
3. Credit history: change **Show** to "Spent" and **When** to "All time" → the address changes (`?kind=spent&range=all`) and only spending rows stay. Reload: the filters stay.
4. Admin: put your own sign-in email in `ADMIN_EMAIL` (`.env.local`), restart → open `/admin/billing`, search your email → your workspace → **Plan paid**: Growth, amount filled in, reference `TEST-UTR-1` → **Record payment and activate** → "Plan active. New balance: …". Press it again with the same reference → "already recorded: nothing changed".
5. Back on `/app/billing` (the balance in the top bar already moved): plan "Growth · paid until <next month>", the history shows "Growth plan, …" with "Valid until" two months away, Invoices lists the payment.
6. Give a bonus of −(your balance − 100) with the note "Test" → the yellow "Only 100 credits left" banner appears on every app page at once; × hides it. Give it back with a positive bonus.
7. Signed in with another account, `/admin/billing` shows "page not found".
8. Daily job: `curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/billing` → `{"plansChanged":0,"workspacesExpired":0,"creditsExpired":0}`; without the header → 401.
9. `npm run db:test` → `all_billing_tests_passed: 43` (expiry maths, payments twice, renewals, rollover, cancel, payment due → ended).

**Abuse protection**

1. `npm test` (limits, messages, email rules, sign-in, onboarding, actions, upload route) and `npm run db:test` → `all_trial_limit_tests_passed: 15`.
2. **Slow down:** without Upstash keys the limits count in memory, so you can try them locally. Lower one number for a moment, e.g. `perUser.trial` of `script` to `2` in `config/limits.ts`, restart `npm run dev`, and press **Write scripts** 3 times → "Slow down a little: you've written a lot of scripts in the last hour. Please wait about 60 minutes and try again." Put the number back.
3. **Disposable email:** on `/signup`, type `test@mailinator.com` → **Email me a code** → "Temporary (disposable) email addresses can't be used…". No email is sent.
4. **Turnstile:** set `NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA` (test key) and in Supabase the test secret `1x0000000000000000000000000000000AA` (Setup A.4), restart → `/login` shows the check under the form; the code is sent only after it ticks. Remove both afterwards, or switch to your real keys.
5. **One trial per person:** sign up with `you+test1@gmail.com`, finish onboarding (600 credits). Sign out, sign up with `y.o.u+test2@gmail.com` → after onboarding: "Your workspace is ready … The free trial was already used…", and the credit pill shows 0. Supabase → `audit_log`: a `trial.refused` row (`already_used`). (Clean-up: delete the test users in Authentication → Users; their `trial_claims` rows stay on purpose: delete them in the Table Editor if you want to test again.)
6. **Uploads:** the 61st upload in an hour on a trial workspace shows the slow-down message in the uploader.

**Safety**

1. `npm test` (messages, targets, the text check + audit log, the output check, jobs, reports, actions, routes, MP4 tagging), `npm run worker:test` (poster check, label switch) and `npm run db:test` → `all_safety_tests_passed: 15`. After pulling: `npm run db:seed-models` (adds the 2 safety models).
2. **Products:** Add a product by hand with the description "Cures acne in 7 days, guaranteed" → a red message: "These product details can't be used: it makes a medical or body-result claim (…)". Nothing is saved. In Supabase → `audit_log`: a `moderation.text_blocked` row with `surface: product`.
3. **Scripts:** in Create ad step 2, pick **Offer & urgency** and type "Earn ₹50,000 a month" as the offer → **Write scripts** → the message says it promises earnings; no script is written.
4. **Image studio:** notes "like Deepika Padukone" → "These notes can't be used: it names a real person…". A safe set appears only after the check (with `FAL_KEY`).
5. **AI label:** Create ad step 5 → the **"AI-generated" label** switch is on (India). Switch it off → a note about the IT Rules appears; the review step says "No visible AI label". Generate → the video has no corner label, but `ffprobe` on the download still shows the AI comment.
6. **Studio video download:** download a product video → `ffprobe -show_entries format_tags=comment file.mp4` shows `ai_generated=true; AI-generated video, made with …`.
7. **Report this ad:** open a share link in a private window → **Report this ad** → pick a reason, type your email → **Send report** → "Thanks for the report". Supabase → `reports`: a new `open` row (with `share_id`, no raw IP). With `RESEND_API_KEY` and `ADMIN_EMAIL` set, the admin inbox gets "Ad reported: …". Send 6 reports quickly → "we've already received several reports".
8. **Presenters:** `/app/presenters` and Create ad step 3 show "Your own presenter — Coming soon with consent verification"; there is nothing to upload.

**Ad templates**

1. `npm test` (`src/lib/templates.test.ts`: the 17 recipes, prefill, trending dates; the orchestrator test for template B-roll) and `npm run worker:test` (end-card text).
2. Open **Templates** (`/app/templates`). In December: **Trending now** shows **Christmas sale** ("Trending · In 6 days" on 19 Dec) and **Wedding season** ("Trending · In season"). Videos play muted; **Pause previews** stops them.
3. Under **All templates**, click **Agency**: only "Agency client pitch". Click **All** again: 17 cards.
4. On **COD available**, click **Use template**. The wizard opens at `/app/create?template=cod-available`. In step 2: hook styles Problem → solution + Offer & urgency are ticked, tone **Desi**, offer "Cash on delivery available". In step 5: music **Upbeat**, captions **Boxed**, end-card button text "Order now, pay on delivery".
5. Change the end-card text to something rude → **Generate**: the content check stops it ("Some lines break our content rules").
6. Home (`/app`): **Ad templates for right now** shows the same Trending cards first, and **All templates** opens the page.
7. With an ad made from **Diwali sale** (needs `FAL_KEY`, R2, the worker): in Supabase `jobs`, the `broll:1` job's input prompt starts "Slow push-in on the product surrounded by glowing clay diyas…", and the finished video's end card says "Shop the Diwali sale".

**Image studio**

1. `npm test` (prompts, set split, tools, creatives, AI note, canvas layout) and `npm run db:test` → `all_image_studio_tests_passed: 17`. After pulling: `npm run db:seed-models` (adds the 3 new models).
2. Open **Image studio** (`/app/images`). Pick a product with a photo, **Studio white** + **Festive Diwali**, shape **4:5**, then **Make 4 images** (40 credits).
   - 4 "Making…" cards appear; after about a minute they turn into images (2 + 2), labelled with their scene. Billing shows −40 credits (20 + 20).
3. On an image: **⋮ → Download**: the file is named `…_studio-white_….jpg`. (Optional: open it in an EXIF viewer: the comment says `ai_generated=true`.)
4. **⋮ → Remove background** (5 credits): a new "Background removed" card, transparent on a checkerboard. **⋮ → Upscale 2×** on it (5 credits): "Upscaled 2×", 2× the size, still transparent.
5. **⋮ → Animate this image… → 5 seconds → Make the video** (75 credits): a "Product video 5s" card plays after a few minutes. **Use as B-roll** in the same dialog: the product's page now shows the image among its photos.
6. **⋮ → Make an ad creative**: type a headline and an offer, turn on the badge (pick "New"), drag the button, switch to **9:16**, then **Download all 3 sizes** (3 PNGs, each with the small "AI-generated" label). **Save to gallery**: it appears under **Creatives**.
7. **⋮ → Delete** on a finished item: it disappears; on a "Making…" item there is no Delete.
8. Filters: **Videos** shows only videos; the address has `?show=video`.

**Translate this ad**

1. `npm test` (steps, pieces, inputs, the orchestrator flow, the translator, actions), `npm run worker:test` (cut / join commands) and `npm run db:test` → `all_translation_tests_passed: 12`.
2. Open a finished ad → **Translate** on the main ad's card.
   - Tamil, Telugu, Bengali and Marathi are listed as "coming soon" and can't be picked.
   - Pick **Hindi** and a voice → **Translate the script (free)**: the hook, body and CTA appear in Devanagari, with the time line. Change a word.
3. **Make Hindi version** (50 credits): the dialog closes and a card **"Hook 1 · Hindi"** appears after the main ad, with Voice → Lip-sync → B-roll (already done) → Assembly. Billing shows −50 credits.
4. Supabase → Table Editor → `render_tasks`: one `lipsync_prep` row for it; when it is done, `jobs` shows its lip-sync pieces running. In R2: `renders/<its id>/lipsync-…/hook-1.mp4`, `.m4a`, `pieces.json`.
5. After about 15 minutes it is **Ready**: play it (the presenter's mouth follows the Hindi voice), download it (`…_hook1-hindi_9x16.mp4`), check the captions are in Hindi.
6. Open **Translate** again on the same version: Hindi is no longer offered.

**Ad library, ad page, share links**

1. `npm test` (filters / search / dates, the library query, share / rename / duplicate / delete, the share page data, single downloads, the page actions) and `npm run db:test` → `all_ad_library_tests_passed: 6`.
2. **Library** (`/app/ads`, with a few ads):
   - Hover a ready card: its video plays muted; move away, it stops. Tab to it with the keyboard: same.
   - Use the filters: the address changes (`?tier=hd…`) and the cards update. Type in Search: it filters after a short pause.
   - Reload the page: the filters stay. **Clear filters** shows all again.
   - Start a new ad, then open My ads: its card says **Rendering** and turns **Ready** by itself when done.
3. **Ad page:**
   - Switch 9:16 / 4:5 / 1:1 and press play. Click **Play** on another version's card: the player shows it.
   - Download a format: the file is named like `glow-serum_hook1_9x16.mp4`.
4. **Share:**
   - **Copy share link**, then open it in a private window: you see the product name, the "Made with YourBrand" badge and only finished versions, without signing in.
   - **Stop sharing**: the link shows "not found".
5. **Rename / Duplicate:** rename it (the title changes). **Duplicate** opens Create ad with everything filled in, named "Copy of …".
6. **Delete:**
   - On a finished ad, confirm the dialog: you're back in My ads and it's gone.
   - In R2, `workspaces/<id>/renders/<version id>/` is empty.
   - Deleting while it renders says to wait.

**More variations + A/B pack**

1. `npm test` (orchestrator `addHookVariations`, `variations.test.ts`, the ad actions, `ab-pack.test.ts`, `zip-stream.test.ts`, the download route).
2. **Needs a finished ad** (`FAL_KEY`, R2, `OPENROUTER_API_KEY`, the worker running): open it in **My ads**.
3. **Make more variations:**
   - Click it. You see the script's unused hooks; tick 2. The footer says "2 new ads · 100 credits".
   - Click **Write hook** (pick a style first): a new hook is added, marked "New".
   - Click **Make 2 variations**. A toast confirms. Two new cards appear: Voice → Presenter → Assembly (no new B-roll). Your balance drops by 100 credits.
   - In Supabase `jobs`, only `hook:<new id>:voice` / `:avatar` (/ `:words`) are new. No new `body:` or `broll:` jobs.
4. **Refusals:** with fewer credits than needed, it says "These variations need … credits and you have …" with **Get credits**. A hook with a medical claim is refused. After 10 versions the button says the ad has all it can have.
5. **Download A/B pack:**
   - Click it: `<product>_ab-pack.zip` downloads. Unzip it: one MP4 per ready ad and format, named `…_hook1_9x16.mp4`, and the CSV.
   - Open the CSV in Excel / Google Sheets: one row per video with its hook text.
   - Signed out, `/api/ads/<id>/ab-pack` answers 401. Another workspace's ad answers 404.

**Captions**

1. `npm run worker:test` (43 tests incl. caption styles, transcript matching, emoji, fonts, safe zones), `npm test` (words step, transcript input, caption edits), `npm run db:test` → `all_caption_tests_passed: 12`.
2. **All 5 styles, no keys:** `npm run worker:sample -- --all-styles` → `worker/out/sample-bold-pop.mp4`, `sample-minimal.mp4`, `sample-karaoke.mp4`, `sample-boxed.mp4`, `sample-emoji.mp4` (about 6 minutes). Check:
   - Bold pop: words appear one by one in capitals.
   - Karaoke: the spoken word turns yellow.
   - Boxed: a dark rounded box hugs each line.
   - Emoji: ✨ above "skin", ⏰ above "today".
   - In every style, the captions sit around 60% down the frame: above the bottom 35%.
3. **Hindi:** `npm run worker:sample -- --hindi --style=boxed` → Devanagari joined correctly inside the boxes, in all 3 formats.
4. **Real run** (needs `FAL_KEY` + the rest): generate an ad.
   - In Supabase `jobs` you see `body:words` and `hook:…:words` (kind `transcript`) finish right after their voice-overs.
   - The worker log says `Captions … timing=transcript`.
5. **Edit captions:** on a **Ready** ad click **Edit captions**, change a word, then **Save and re-make video**.
   - The card shows Assembly running again, then Ready.
   - The worker log says `timing=edited`.
   - R2 has new `ad-9x16-<stamp>.mp4` files (the old ones are gone).
   - The edit count goes up (5 at most).
   - Text with a medical claim is refused.

**File uploads (Brand kit → Logo)**

1. `npm test` → the upload tests pass (rules, R2 helper with fake storage, the API route: 401 / 403 / 400, and the logo action: wrong workspace, missing file, too-big file deleted).
2. Without R2 set up: open `/app/brand-kit`. Drag an SVG onto "Upload logo" → "Logo must be a JPG, PNG or WebP image." Choose a PNG over 2 MB → "must be 2 MB or smaller". Choose a small PNG → preview, then "File storage isn't available right now" (expected until R2 is set up).
3. After the R2 setup steps (section 4): choose a small PNG logo → preview + progress bar → "Saving…" → "Uploaded". The uploader now shows "Current logo" and the logo appears on the end card of the preview. In Cloudflare → R2 → your bucket → **Objects**, the file is under `workspaces/<id>/logos/`.
4. Upload another logo → it replaces the first; the old file disappears from the bucket.
5. On a phone (or a narrow window) the upload box fits the screen; "tap to choose" opens the photo picker.
6. If step 3 fails with "Upload was refused" or "Couldn't upload the file", check the CORS policy (step 4 of the R2 setup) includes the exact address in your browser bar.

**AI providers**

1. `npm test` → the provider tests pass (fake answers: fal queue states, webhook signatures incl. a tampered body, Prodia jobs and prices, OpenRouter JSON).
2. Put real keys in `.env.local`: `FAL_KEY` (fal.ai/dashboard/keys, add a few dollars of balance), `PRODIA_API_KEY` (app.prodia.com/api, needs Prodia Pro), `OPENROUTER_API_KEY` (openrouter.ai/settings/keys, add credits). Run `npm run env:check`.
3. `npm run providers:test`. You should see `✔ fal`, `✔ prodia`, `✔ openrouter`, each with seconds and cost, and a total under $0.01. Open the fal image link in the browser; open the Prodia image from the path printed.
4. A missing key only fails that provider, with the name of the key to add.

**Prompt enhancer and text moderation**

There is no page for these yet, so they are tested in the terminal:

1. `npm test` → `src/server/llm.test.ts` passes (13 tests with fake OpenRouter answers: image and B-roll prompts, the `OPENROUTER_MODEL` switch, clean and flagged text, retries after bad answers / 429 / 503, giving up after 3 tries, no retry on 402, too-long text).
2. Optional: to use another model, add e.g. `OPENROUTER_MODEL=openai/gpt-4.1-nano` to `.env.local` and run `npm run env:check`. It shows `OPENROUTER_MODEL` as set (empty = "using default").
3. `npm run providers:test -- openrouter` checks that your OpenRouter key works (same default model).

**AI model catalog**

1. `npm run db:seed-models` → "Saved 13 models" and the 3 tier presets. Run it again → same counts (nothing duplicated).
2. Supabase → Table Editor → `models`: 13 rows (OmniHuman has `enabled` = false). `ad_tier_presets`: 3 rows (standard, hd, premium).
3. `npm test` → 32 tests pass (includes `getEnabledModels` / `getTierPreset`). `npm run db:test` → `all_credit_tests_passed: 45` and `all_catalog_tests_passed: 10`.
4. Try the safety rule: in SQL Editor run `update ad_tier_presets set broll_model_id = avatar_model_id where tier = 'hd';` → error "The B-roll of the hd preset must be a video model." (nothing changes).

**Database (after the "Database setup" steps in section 4)**

1. Supabase dashboard → **Table Editor**: 20 tables, each marked "RLS enabled".
2. **Authentication → Users → Add user → Create new user** (any email, tick "Auto confirm"). Then Table Editor → `profiles`: a row for that user appeared by itself.
3. **SQL Editor** → run `select * from workspace_credit_balance;` → no rows yet (no workspaces).
4. **Advisors → Security Advisor** → no errors.
5. In the project: `npm run db:types` creates `src/lib/supabase/types.ts`; `npm run typecheck` passes.

**If something goes wrong**

- "Port 3000 is in use": another server is still running. Close that terminal, or use the URL Next.js prints (e.g. http://localhost:3001).
- Page is blank or shows an error overlay: read the red message in the terminal and the browser, and paste it to Claude.

---

**Automated tests (Prompt 45)**

1. In a terminal: `npm test` → ends with "Test Files 99 passed", "Tests 711 passed".
2. `npm run build`, then (PowerShell) `$env:E2E_BROWSER_CHANNEL="msedge"; npm run test:e2e` → "1 passed, 4 skipped" (the home page in Edge; the full flow only runs on GitHub).
3. Open https://github.com/PRATIK901/AI-image-and-Video → **Actions** → **CI** → the newest run. Both jobs have a green ✓. Inside "End-to-end tests", the step "Run npm run test:e2e" lists 5 passed tests.
4. Every commit on GitHub now shows a ✓ or ✗ next to it. A ✗ means a check failed: open it to see which.

**Beta program (Prompt 48)**

1. `npm run db:test` → ends with `all_beta_tests_passed = 37` (and `all_security_tests_passed = 45`).
2. Open `/changelog` → 5 entries, newest first (footer → Changelog).
3. In the app: account menu (round initials, top right) → **Send feedback** → write a few words, attach a screenshot → **Send feedback** → toast "Thanks!". Open `/admin/feedback` → it's there with the picture; click **Done**. The `ADMIN_EMAIL` inbox gets an email (with `RESEND_API_KEY` set).
4. `/admin/invites` → make `BETA-TEST`, 400 credits, 2 teams → open **Billing & credits** → "Have an invite code?" → `beta-test` → **Redeem** → "400 bonus credits added", balance +400, history shows "Invite code BETA-TEST". Redeem again → "Your workspace already used an invite code." Generate an HD ad → still refused on trial (bonus credits keep the trial's limits).
5. In a private window open `<site>/invite/BETA-TEST` → sign-up says the code will be added → sign up with another account → after onboarding the balance is 600 + 400.
6. **Invite friends** in the menu → copy the link → open it in a private window → sign up with a new account → make an ad → when it's ready both workspaces get 200 bonus credits (Billing → history), and the referrer's page shows "Credits you earned 200".
7. "What's new": in Supabase → Table Editor → `profiles` → set your `whats_new_seen` to `2026-12-18-captions` → reload `/app` → the popup lists the newer entries → **Got it** → reload: gone.

**Production (Prompt 47)**

1. `npm run prod:env-check` → ends with "All environment variables look good." (warnings about `r2.dev` and `EMAIL_FROM` are expected without a domain).
2. `npm run worker:test` → includes the health check and the job check timer.
3. The live site: the checklist in step 10 of "Going live (production) — step by step" (section 4).

**Security (Prompt 46)**

1. Database rules: `npx supabase db query --linked -f supabase/tests/security.test.sql` → the last result says `all_security_tests_passed = 40` (it acts as a second team and tries to read and change the first team's data; everything is rolled back). `npm run db:test` runs it with the others.
2. Headers: `npm run build`, `npm start`, then in a second terminal `curl -I http://localhost:3000/` → you see `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `Permissions-Policy`, and no `X-Powered-By`.
3. In the browser (with `npm start` running): open http://localhost:3000, press F12 → **Console**. There are no red "Content Security Policy" errors. Sign in, open an ad and a product page, upload a logo in the brand kit: still no CSP errors.
4. Framing is refused: on any other website, open the console and run `document.body.innerHTML = '<iframe src="http://localhost:3000"></iframe>'` → the frame stays empty ("refused to connect").
5. Rate limit on saved words: save a product or edit captions many times quickly (more than the hourly "script" limit in `config/limits.ts`) → "You've written a lot of scripts in the last hour…".
6. Brand kit end card: in the brand kit, set the button text to something that breaks the content rules (e.g. "Cures acne"), turn on the end card in the wizard and press Generate → refused with the content message, no credits spent.
7. `npm audit` → 6 high (the known email-tool warning above); `cd worker; npm audit` → 0.

### Your data (download and delete)

1. Sign in with a **test** account (not your admin email) that has made an ad or uploaded a product.
2. Open **Settings** → "Your data" → **Download my data**. A file `<brand>-data-<date>.zip` downloads. Open it: the ads, photos and logos are in folders, and `account.json` lists your details and credit history.
3. Click **Delete account**. The button in the dialog stays off until you type the account's exact email (capital letters don't matter). Type it and click **Delete my account for good**.
4. You land on "Your account is deleted". Going to `/app` now asks you to sign in. In Supabase the profile, workspace and sign-in are gone, and in R2 the folder `workspaces/<id>/` is empty.
5. Try it while an ad is being made: you get "Something is still being made…" and nothing is deleted.
6. Admin: `/admin/users` → search a test person → type their email under "Delete account" → confirm. Your own admin account shows no delete button.

## 8. Good to know (gotchas)

- **Bonus credits keep the trial's limits.** Invite and referral credits (`bonus`) don't make a workspace "paid": its ads stay Standard and watermarked until it buys credits. To give a tester full access, add credits with the admin bonus at `/admin/users` (type `grant`), which does end the trial limits.
- **Changelog ids never change.** The "What's new" popup remembers the newest id each person saw; renaming an id shows nothing to anyone who saw it (unknown id = nothing new). Add new entries at the top of `config/changelog.ts`.
- **Invite and referral links use a cookie** (`yb_invite`, `yb_ref`, 30 days, only until onboarding finishes). Someone who opens the link and signs up on another device doesn't get the code: they can type an invite code on the Billing page (referrals can't be added later).
- **Two sets of settings:** `.env.local` = your computer (development project), `.env.production.local` = the live site (production project). `npm run …` commands use the first, `npm run prod:…` only the second. Migrations go to production with `npx supabase db push --db-url "…"` (step 1b of "Going live"), never by re-linking the CLI (`npm run db:test` runs on the linked project).
- **The worker's health check:** Railway marks the worker unhealthy when `/health` answers 503 (its loop silent for 2 minutes). A deploy that never says `Health check ready` in the log needs the variable `PORT=8080`.
- **Without a domain, only you get emails** (Resend's test sender, Supabase's built-in sender). Testers sign in with Google (added as test users in Google Cloud) until the domain is verified.
- **A new outside service used from the browser must be added to the CSP** (`src/lib/security-headers.ts`): a script, an API the browser calls, a frame, or a host for pictures / videos. Otherwise the browser blocks it and the console shows "Refused to … because it violates the Content Security Policy". Then rebuild.
- **The CSP is built when the app builds / starts** (`next.config.ts`): after changing `NEXT_PUBLIC_SUPABASE_URL`, `R2_PUBLIC_URL`, `R2_ACCOUNT_ID`, `NEXT_PUBLIC_POSTHOG_HOST` or `NEXT_PUBLIC_SENTRY_DSN`, redeploy.
- **HSTS tells browsers to use only https for 2 years, also on subdomains.** Make sure every subdomain of the real domain has https before going live (Vercel does this for its own domains).
- **Users can't change a started ad in the database any more** (only rename and share). New features that change a started ad must do it on the server with the admin client, like the orchestrator.
- **Never put `E2E_FAKE_SERVICES_URL` in `.env.local` or Vercel.** It sends every provider call to a fake server (only for the automated tests). On Vercel the app refuses it.
- **`npm run build` fails with `EPERM` / `EBUSY` in `.next`:** OneDrive is syncing the build folder. Wait a few seconds, delete the `.next` folder, and build again.
- **A server action that calls `redirect()` can't show a message or be undone in the browser.** So create / duplicate / generate return `{ href }` and deletes return `{ ok: true }`, and the button opens the page. Do the same for new actions.
- **Page transitions use the browser's View Transitions** (through React). Browsers without them switch pages at once. Two elements on one page must never have the same `anchored-[…]` name: the browser then skips the whole transition.
- **The "first ad" confetti is remembered per browser**, so a teammate (or you on your phone) can see it once too.
- **Changing models now happens in `/admin/models`**, and `npm run db:seed-models` refuses to undo those changes: when it says the database differs, copy the values into `scripts/seed-models.ts` (so the file stays the record) or run `npm run db:seed-models -- --overwrite`. Keep the presenter / lip-sync / image credits equal to `config/pricing.ts` (the page warns you).
- **Provider cost is an estimate for fal jobs** (fal doesn't report prices): it is right when "Our cost" in `/admin/models` matches fal's price page. Check fal's invoice now and then. Gross margin compares a period's payments with that period's costs (credits bought this month may be used next month).
- **Suspension takes effect on the next page or action;** a page already open keeps showing until it reloads. Supabase stops their sign-in token from renewing (within an hour).

- **Emails need a verified domain before launch.** With `EMAIL_FROM` empty, Resend's test sender only delivers to your own Resend account — customers get nothing (their emails show as `failed` in `/admin/emails`, then give up after 5 tries). Verify your domain at resend.com/domains and set `EMAIL_FROM`.
- **Email never blocks the app:** if Resend or the outbox is down, the action still succeeds and the problem is only logged. Check `/admin/emails` → Latest emails for `failed` rows and their errors.
- **The monthly summary depends on the daily email cron** (`/api/cron/emails`, Hobby-friendly). If it doesn't run on days 1–3 of a month, that month's summaries are skipped. Summaries and other bulk emails go out about 8 a second (Resend's limit is 10 a second per team).
- **Email images must be public:** the "ad ready" poster is loaded by the email app from R2 (`R2_PUBLIC_URL`). From `localhost` links in emails point to `http://localhost:3000` (set `NEXT_PUBLIC_APP_URL` on Vercel).

- **Recording a UPI payment twice is safe, a typo isn't:** the reference (UTR) is what makes a payment unique. Use the real UTR from your UPI app; the same UTR again changes nothing, a different one adds the credits again. Mistakes are fixed with a negative bonus (with a note).
- **Billing's daily job must run** (`/api/cron/billing`, daily, works on Vercel Hobby). Without it plans never become "Payment due" and old credits never expire. Every payment recorded also expires that workspace's due credits first.
- **Old free trials don't expire:** trial credits given before 2026-12-19 have no expiry date (dev data only). A refund of a job held before its batch expired comes back without an expiry date (rare, and in the customer's favour).
- **`ADMIN_EMAIL` is also the admin login.** Changing it changes who can open `/admin/billing`. While it's empty nobody can.

- **On Vercel, set the Upstash keys.** Without them every server instance counts limits on its own (and forgets them), so the limits are much weaker. Upstash's free plan is plenty to start.
- **Turnstile: set the site key and Supabase's CAPTCHA secret together.** Only Supabase's part on → every email sign-in fails with "the check didn't work". Only the site key → the check shows but nothing verifies it.
- **Changing `WEBHOOK_SECRET` resets the trial memory** (old `trial_claims` hashes no longer match), so people could get a second trial. Keep it fixed once you have users.
- **Several people in one office** may share one IP: the 4th new trial from it in a day is refused (they still get a workspace and can buy a plan). Raise `trialLimits.perIpPerDay` if this bites.
- **Safety needs three settings to be fully on:** `FAL_KEY` (output check), `OPENROUTER_API_KEY` (text check; without it, text can't be checked, so forms refuse with "We couldn't check this text right now") and `RESEND_API_KEY` + `ADMIN_EMAIL` (report emails; reports are saved even without them). While `EMAIL_FROM` is empty, Resend's test sender only delivers to your own Resend account's email: use that as `ADMIN_EMAIL`, or verify a domain.
- **The NSFW checker only looks for adult content.** Violence, hate symbols or real faces in a picture aren't caught by it (the prompts are text-checked for those first). A blocked ad's AI steps were spent: review the `audit_log` row and grant credits by hand if the block was wrong.
- **Festival dates of the lunar calendar need a yearly update.** Diwali, Holi, Raksha Bandhan and Eid move every year. `config/templates.ts` lists approximate dates for 2026 and 2027; after the last listed date a template just stops trending (no error). Add the next year's dates each year (check a published festival calendar).
- **Next.js 16: "middleware" is now `src/proxy.ts`** (same idea, new name; it runs on the Node.js runtime). Its `matcher` must be written out by hand — keep it in sync with `protectedPrefixes` in `src/lib/redirects.ts`. The proxy is only a quick check: pages still verify the user (`requireOnboardedUser()`), always inside `<Suspense>` because they read cookies.
- **The code in the email has 8 digits?** Set Supabase → Authentication → Sign In / Providers → Email → **Email OTP length** to `6` (must match `otpLength` in `config/onboarding.ts`).
- **Sign-in emails send a link instead of a code?** The Supabase email templates ("Magic link" and "Confirm signup") must contain `{{ .Token }}` — see "Sign-in setup". Supabase may refuse template changes until custom SMTP is set up (step 4 there). Meanwhile the **link works too**: open it **in the same browser** where you asked for the code (it goes through `/auth/callback`, which must be in the Redirect URLs). Opened in another browser or app (e.g. a phone's mail app), it fails with "That sign-in link didn't work" — use the code instead.
- **"Too many attempts" when testing email sign-in:** Supabase's built-in email sender allows only a few emails per hour. Wait, use Google, or set up Resend SMTP (see "Sign-in setup", step A4).
- **Google sends you to the home page instead of `/app`:** `http://localhost:3000/auth/callback` (or your domain's) is missing from Supabase → Authentication → URL Configuration → Redirect URLs.
- **Google says "redirect_uri_mismatch":** the Authorized redirect URI in Google Cloud must be exactly Supabase's `https://<project-ref>.supabase.co/auth/v1/callback`.
- **Google says "Access blocked … has not completed the Google verification process":** the app is in Testing and your Gmail isn't a test user — add it under Google Auth Platform → Audience, or publish the app.
- **Live updates need the table in Supabase Realtime.** Tables are added by a migration (`alter publication supabase_realtime add table …`); now `credit_ledger`, `ad_variants` and `render_tasks`. In the browser, call `await supabase.realtime.setAuth()` **before** subscribing (see `CreditPill`): otherwise the channel joins as an anonymous visitor, Row Level Security hides every row and you silently get no updates (or "Unable to subscribe to changes" with a filter).
- **App pages and Suspense:** everything that reads the user (`getAppContext()` in `src/server/dashboard.ts`) must sit inside `<Suspense>` with a skeleton. The app frame (sidebar, tab bar, top-bar outline) is static, so it shows instantly.
- **The top bar must fit a 320 px phone.** The left side (workspace name) shrinks and cuts off with "…"; the right side never shrinks. Test new top-bar items at 320 px wide.
- **Database: never edit a pushed migration.** Supabase records which files ran. To change the database, add a new file (`npx supabase migration new <name>`), push it, then `npm run db:types`.
- **Database: `select('*')` fails on `models`, `jobs`, `payments` and `reports`** for signed-in users ("permission denied"), because they hide some columns (our costs, raw payment data, reporter email). Ask for the columns you need by name, e.g. `.from("models").select("id, name, credits, badge")`. The server's admin client (service role) can read everything.
- **Database: only the server writes credits, jobs, models, payments.** Use the admin client (`src/lib/supabase/admin.ts`, service role) in trusted server code; never give users a way to insert ledger rows.
- **Change credits only through `src/server/credits.ts`** (the Postgres functions), never with a direct `insert into credit_ledger`: the functions lock the workspace, check the balance and trial rules, and make retries safe. Only exception: the free trial, written by `complete_onboarding`.
- **The Standard presenter is H3 Max Lip Sync at 480p** (`minimax/h3-max/lip-sync/image-to-video`, since 2026-12-24; FlashTalk was deprecated on fal and is switched off). H3 refuses audio shorter than 5 s, so `src/server/presenter-audio.ts` sends it a copy of short voice-overs with silence added (`padMp3()`, `src/lib/mp3-pad.ts`; saved as `jobs/<job id>/voice-padded.mp3`). The finished ad still uses the original voice-over and the worker cuts the clip to its length, so the silence never shows. Its pages disagree on long audio (landing page: cut at 15 s; API page: up to 15 minutes): test a 30 s Standard ad before relying on it.
- **Kling LipSync costs more than the brief said, and takes only short clips.** fal bills **$0.014 per second** of input video (rounded up to 5 s), not per 5 s, and accepts **2–10 s** clips. A 20 s ad is lip-synced in 2–3 parts (built in Prompt 33, see "Translations cost us more" below for the real numbers).
- **Don't put Seedance 2.0 Fast back into a preset** without redoing the maths: at $0.2419/s it made Standard ads lose money (see "AI model catalog" → "What an ad really costs us").
- **Changing a model or preset:** in `/admin/models` (logged), then copy the change into `scripts/seed-models.ts`; never in the Supabase dashboard. Keep avatar / lip-sync / image credits equal to `creditCosts` in `config/pricing.ts`.
- **Change a job's status only through `finish_job` / `start_job`** (via `src/server/jobs.ts`), never with a plain update: they keep status and credits in step and make repeats harmless.
- **Vercel Hobby can't run the 5-minute cron**, so the render worker does (`CRON_SECRET` in its Railway variables, the same value as on Vercel); `vercel.json` keeps a daily run as a backup. If the worker is down, Prodia jobs and lost webhooks wait for the daily run. Vercel runs crons only on production deployments, never retries a failed run, and reads `CRON_SECRET` at build time (redeploy after changing it).
- **Webhooks need a public https address.** fal drops `localhost` webhooks; jobs created while developing without a tunnel only finish through the cron route (call it by hand). See "Webhooks on your computer".
- **Prodia jobs have no webhook**: they finish only when the cron (or `/api/webhooks/prodia`) asks Prodia — at most ~5 minutes late, and Prodia keeps results for 1 hour.
- **R2 needs CORS for browser uploads.** Without the CORS policy (section 4) the upload stops with "Couldn't upload the file". Every site address (localhost, preview, live) must be listed.
- **Signed upload links only work on the R2 address** (`….r2.cloudflarestorage.com`), never on a custom domain — that's how `getSignedUploadUrl` builds them. Custom domains are for reading files.
- **Keep `requestChecksumCalculation: "WHEN_REQUIRED"`** in `src/lib/r2.ts`. New AWS SDK versions otherwise add checksum fields to signed links, and browser uploads fail (checked: the unit test watches for it).
- **Never trust a key from the browser:** before saving one, check it with `isUploadKeyOf()` and `getObjectInfo()` (see `saveKitLogo`). Files uploaded but never saved (user closed the tab in between) stay in the bucket: a cleanup job comes later.
- **Logo palette needs CORS:** the editor reads logo colours in the browser from the R2 file, which only works when the bucket's CORS policy allows `GET` from your site address (it does if you pasted the policy from "File storage setup"). Otherwise it says "Couldn't read colours from the logo" and the colour pickers still work.
- **Brand-kit choices live in two places:** tones and end-card styles are in `config/brand-kit.ts` **and** in a database check. Adding one = edit the config + a new migration. A new caption font = config + `src/components/brand-kit/caption-fonts.ts` (+ the font file in the render worker's Dockerfile, from the caption-styles prompt on).
- **Prodia has no webhooks** (checked 2026-12-17): its jobs must be polled (`getStatus`) by a background check, and their results disappear after 1 hour. fal does call webhooks, but only on a public `https://` address — `localhost` calls are dropped, so testing fal webhooks locally needs a tunnel (e.g. a deployed preview).
- **fal status/result need the model id**, not just the request id (fal's URL is built from it). The fal client handles the "owner/app only" status URL rule for us.
- **Files in `src/lib/providers/` import each other with `.ts` endings and no `@/`** so `scripts/test-providers.ts` can run them with plain Node.js; Next.js accepts this too (checked with a build). Scripts that load `server-only` files run with `node --conditions=react-server` (see the `providers:test` npm script).
- **OpenRouter `usage.cost` is in OpenRouter credits** (1 credit = $1). A 402 error means the OpenRouter balance is empty.
- **Supabase typed queries need ONE string literal.** `.select("a, " + "b")` or a template string loses the types ("GenericStringError"); write the whole select as one literal (see `getTierPresets`).
- **Writing a credit test?** Add checks to `supabase/tests/credits.test.sql` (keep the `begin … rollback`), and run it locally first if you can; `npm run db:test` runs it on the linked project.
- **Plans exist twice on purpose:** `config/pricing.ts` is the source of truth for the website; the `plans` table copies it for billing (same ids `starter` / `growth` / `agency`). Change both together. The `plans`, `presenters` and `voices` tables start empty — they get filled in later prompts. `models` and `ad_tier_presets` are filled by `npm run db:seed-models` (Prompt 17).
- **Route groups:** folders in brackets like `(marketing)` organise files but do not appear in the URL.
- **Folders with only a README are not pages.** A URL only exists once a folder has a `page.tsx`.
- **shadcn components and `cn`:** new shadcn versions import `cn` from a package called `cn`, and the toast adds `next-themes`. We use our own `cn` in `src/lib/utils.ts` (clsx + tailwind-merge) and no theme switcher. Always add components with `npm run ui:add -- <name>`, which fixes the import for you.
- **shadcn "accent" ≠ brand accent.** In shadcn, `accent` means the grey hover highlight in menus. Our electric colours are `brand-violet`, `brand-cyan` and `bg-brand-gradient`.
- **Imports:** `@/…` points to `src/…`; `@config/…` points to `config/…`.
- **Never read `process.env` directly.** Use `publicEnv` / `serverEnv` from `@/lib/env`. When adding a new variable: add it to `.env.example` (with a comment), to the schema in `src/lib/env.ts`, and to the table above.
- **`NEXT_PUBLIC_` = public.** Anything with that prefix ends up in the browser. Secrets must never have it.
- **`import "server-only"`** at the top of a file means: this file holds secrets. If browser code imports it, the build fails on purpose.
- **Supabase key names:** Supabase now issues "publishable" (`sb_publishable_…`) and "secret" (`sb_secret_…`) keys; the old `anon` / `service_role` keys are being retired. Our variables keep the old names but accept either kind: publishable → `NEXT_PUBLIC_SUPABASE_ANON_KEY`, secret → `SUPABASE_SERVICE_ROLE_KEY`.
- **Sentry variable name:** it is `NEXT_PUBLIC_SENTRY_DSN` (not `SENTRY_DSN`) because the browser also needs it to report errors. A DSN is safe to be public.
- **`npm run ui:add` and existing components:** new shadcn components often re-download files they depend on (like `button.tsx`). The script backs up our restyled files and puts them back, so only brand-new files are added.
- **Brand icons:** lucide-react v1 removed brand logos (Instagram, YouTube…), so they are small SVGs in `src/components/marketing/social-icons.tsx`.
- **Flag emoji on Windows:** Windows shows 🇮🇳 as the letters "IN", so the footer draws the flag as an SVG instead.
- **Current year / dates:** with Next.js 16 Cache Components, `new Date()` in a server component breaks the build. The footer uses a `"use cache"` function with `cacheLife("days")`, so the home page stays pre-built and refreshes daily (that's why the build shows `/  1d`).
- **Videos only load when visible.** `LazyVideo` waits until a phone is on screen before downloading its MP4, pauses it when it scrolls away, and never loads videos for "reduce motion" or "data saver" visitors. Keep sample MP4s small.
- **Don't hide things with `useReducedMotion()` in the first render.** The server doesn't know the visitor's motion setting, so removing an element based on it makes the server and browser HTML differ (React "hydration error #418"). Hide it with the `motion-reduce:hidden` class instead (see the wall's pause button).
- **"404" lines in the browser console** for `/features`, `/pricing`, `/login`, `/signup`… are the navbar prefetching pages that aren't built yet. Harmless; they disappear as those pages are added.
- **"~70% cheaper" is a comparative claim.** Indian advertising rules (ASCI) and consumer law require it to be true and provable. Before launch, check competitors' current prices per ad, keep screenshots, and update `config/landing.ts` if needed. With the comparison values ($2.9 vs ~$11 per ad) it works out to about 74% cheaper, so the hero claim matches the table.
- **Prices live in one place: `config/pricing.ts`.** "From ~₹200 / $2.9 per standard ad" (Starter ₹1,999 / $29 ÷ 2,000 credits × 200) and "about 60 standard ads" (Agency 12,000 ÷ 200) are calculated from it, so they can't drift. Never type a price or credit number into a component or into `config/landing.ts`.
- **Keep the database in sync with `creditCosts`.** CLAUDE.md says the app reads model costs and credit prices from the database `models` table. When that table is built, seed its credit prices from `creditCosts` in `config/pricing.ts` so the website and the app always charge the same.
- **FAQ answers marked DRAFT are business decisions** (credit rollover, cancellation, refunds). Confirm them and make the Terms / Refund Policy say the same before launch. "No card needed" for the trial and "Taxes may apply at checkout" also need confirming once a payment provider (and GST handling) is chosen.
- **`x-vercel-ip-country` only exists on Vercel.** Locally there is no header, so you always see INR first. The header only picks the starting currency; it never affects what anyone is charged.
- **Set `NEXT_PUBLIC_APP_URL` to the real domain in production** (Vercel → Settings → Environment Variables). Canonical links, the sitemap, robots.txt, structured data and share-image links are all built from it; left at `localhost` they would point search engines to your computer.
- **Instant navigation: read `params` inside `<Suspense>`.** Next.js 16.3+ checks that clicking a link opens a page instantly. Dynamic pages (`/use-cases/[slug]`, `/blog/[slug]`) must not `await params` at the top of the page — that ties the prefetched page frame to one URL and shows the "Next.js encountered URL data during prerendering or a navigation" insight in dev. Instead the page passes `params` to a child (`UseCaseContent`, `BlogPostContent`) wrapped in `<Suspense>` with a matching skeleton. The prerendered HTML still contains all the text and JSON-LD (React streams it into the same file and swaps it in at once), so SEO and link previews are unaffected. `generateMetadata` may still await `params`.
- **Unknown use-case or blog addresses** (e.g. `/blog/typo`) show the 404 page with a `noindex` tag, but the status code is 200: with Cache Components the page frame is streamed before the slug is checked. Search engines still won't index them. Only addresses listed in the config are built.
- **Share images and `pageMetadata`:** Next.js replaces (doesn't merge) a parent's `openGraph` settings, and an image named in a page's metadata beats the page's own `opengraph-image.tsx`. So `pageMetadata()` adds the default image, and pages with their own image file pass `ownImage: true`.
- **Function names starting with `use`** (e.g. `useCaseHref`) are treated as React hooks by the linter. That's why the helpers are called `pathForUseCase` and `samplesFor`.
- **Fonts in share images** come from `src/assets/fonts/` (next/og needs the raw files). Space Grotesk and Inter are free under the SIL Open Font License.
- **Navbar "Features" still goes to `/features`**, which doesn't exist yet (404).
- **The legal pages are templates.** Each page file and each `config/legal/*.ts` file starts with `// Template — have a lawyer review before launch.` Before launch: fill in every `[placeholder]` in `config/company.ts`, create the `legal@`, `abuse@` and `grievance@` inboxes, have a lawyer review all six pages, and make sure the product really does what they promise (AI labels + metadata on every output, moderation before generating, automatic credit refunds, 30-day file deletion, response times). Sources summarising the 2026 IT Rules amendment disagree on the exact grievance deadlines, so the timelines are kept in one place (`grievanceTimelines`) for the lawyer to confirm.
- **Refund Policy and pricing FAQ must agree.** Both say: failed generations refunded in credits automatically, no credit rollover, cancel anytime until the end of the paid period. Payment-refund rules (7-day first-plan refund under 10% use) are a DRAFT until a payment provider is chosen.
- **Legal pages moved from `/legal/...` to top-level URLs** (`/terms`, `/privacy`, …) as requested. All links come from `siteConfig.links`, so nothing else needed changing.
- **Build fails with `EPERM: operation not permitted, unlink '...\.next\...'`?** OneDrive turned a build folder into a cloud placeholder that Next.js can't delete. Stop `npm run dev` / `npm start`, delete the `.next` folder (it is rebuilt every time), and build again. Moving the project out of OneDrive avoids this for good.
- **Analytics numbers are a sample.** PostHog counts only people who click "Accept analytics", and ad blockers stop its browser part (page views). Product events come from our server, so ad blockers don't lose them, but they follow the same consent. Use PostHog for rates between steps and `/admin` for exact totals.
- **Testing PostHog with a robot browser (Playwright, Lighthouse, Puppeteer):** PostHog drops events from browsers that say they are automated ("Events are being dropped because the user agent looks like a bot" in the console). That's PostHog protecting your numbers, not a bug in the app. Test analytics in a normal browser window.
- **Never add personal data to an event.** Event properties are typed in `config/analytics.ts`; ids, counts, tiers and model names are fine, names / emails / phone numbers / product links are not. Addresses are cleaned automatically before PostHog (`src/lib/analytics-url.ts`) and secrets / emails are removed from Sentry reports (`src/lib/scrub.ts`).
- **Lighthouse SEO 92 with "robots.txt is not valid … Timed out fetching resource"** on this laptop: robots.txt is fine (check http://localhost:3000/robots.txt); Lighthouse gives up after 2 seconds when the computer is busy (on 2026-12-24 OneDrive was using about 85% of the CPU after a build). Wait until the computer is quiet and run it again (it gave 100 three times in a row).
- **Other OneDrive troubles seen on 2026-12-23:** (1) the build crashed with a Turbopack "panicked … task is missing in memory or persistent storage" message: its saved build cache in `.next/cache` was broken. Delete `.next/cache` and build again. (2) OneDrive brought back `src/components/dashboard/festival-card.tsx`, a file deleted on purpose in Prompt 35, which stopped the build ("no exported member 'FestivalTemplate'"). If a file that `git status` lists as new (`??`) appears and you didn't make it, delete it. (3) OneDrive syncing the build files makes builds and Lighthouse slower and the scores jumpy. Best fix for all three: move the project to a folder outside OneDrive (e.g. `C:\dev\yourbrand`) and keep it safe with git (GitHub) instead.
- **Showcase sound is a placeholder.** The generated showcase clips have a soft chord as stand-in audio so the "with sound" player can be tested. Grid tiles are always muted; only the player plays sound.
- **Showcase config lives in `config/showcase.ts`** (not `src/config/`): all config files sit together in the root `config/` folder, imported as `@config/...`.
- **"40+ presenters" must be true at launch.** Update `presenterCount` and the feature title in `config/landing.ts` to the real number of AI presenters.
- **`/design` is hidden, not secret.** It is not linked and asks Google not to index it, but anyone who types the URL can see it. It contains no private data.
- **`AGENTS.md` is managed by Next.js.** `next dev` re-writes it. Don't edit it by hand.
- **Never `fetch()` an address a user gave us** (or one found on a page they gave us, like product photos). Use `safeFetch()` from `src/server/safe-fetch.ts`: plain `fetch()` (and `uploadFromUrl()` in `r2.ts`, which is meant for AI-provider links) would let someone make our server open internal addresses (SSRF).
- **Amazon and Flipkart often block automatic readers** (error 503 / 403 or a "prove you're human" page). The import then falls back to the manual form; that's expected. Amazon pages that do load usually have an empty main price (it is filled in by the browser later), so the import leaves the price empty rather than taking a sponsored product's price.
- **IPv6-only networks (e.g. many Indian mobile networks) use NAT64:** DNS answers like `64:ff9b::17e3:2620` are a public IPv4 address in disguise. `isPublicAddress()` judges them by the IPv4 address inside, so imports work there and `64:ff9b::7f00:1` (127.0.0.1) stays blocked.
- **Pages with an id in the address (`/app/products/<id>`):** the sidebar and phone tab bar read the address inside `<Suspense>` (Next.js 16 can't know it while prerendering such pages), so they appear first without the active highlight. Any new client component in the `/app` layout that calls `usePathname()` needs the same.
- **MiniMax has no Indian-English or Hinglish voices of its own**, and only one male Hindi voice. The Indian-English and Hinglish rows reuse the Hindi voices with another `language_boost`: listen before publishing. To add voices later, pick ids from MiniMax's "System voice ID" page (exact spelling), add them to `scripts/voice-catalog.ts`, and run `npm run voices:seed`.
- **No word timestamps from MiniMax:** `synthesize()` returns `words: null`; the ads get theirs from the speech-to-text "words" step (Scribe v2). If that step fails, the worker **estimates** timing from the voice's length (usually close, not word-perfect).
- **Scribe's Hindi code isn't on fal's page:** we send `language_code: "hin"` (ISO 639-3, like fal's example "eng"). If fal refuses it, the words step fails and Hindi ads fall back to estimated timing: test one Hindi ad when `FAL_KEY` is set, and if needed send nothing (auto-detect) in `transcriptInput()`.
- **Reels safe-zone numbers:** Meta's own Reels ads page couldn't be opened on 2026-12-18 (404). We use the widely given Meta figures (top 14%, bottom 35%, sides 6%); change `safeZones` in `worker/src/render/safe-zones.ts` if Meta publishes others.
- **Image studio prices (chosen 2026-12-19, change them in `config/pricing.ts` + `scripts/seed-models.ts`, then `npm run db:seed-models`):** background remove 5 credits (our cost $0.018 ≈ ₹1.6), upscale 5 credits (~$0.02), product video 75 credits per 5 s (~$0.42 ≈ ₹37). Not watermarked for trial workspaces (only ads are).
- **Seedream may return fewer images than asked** (e.g. its safety checker): those cards say "The AI made fewer images than asked for", and the job's credits are not refunded in part (the set is one price per scene).
- **The creative editor reads images straight from R2**: it needs the bucket's CORS policy to allow `GET` from your site (the policy in "File storage setup" does). Otherwise the editor says it couldn't load the image.
- **Downloads from the creative editor happen in the browser**: its text is checked only when you **Save to gallery**.
- **Translations cost us more than the brief's ~₹10.** A 20 s ad is about 25 s of lip-sync after rounding (each piece is billed rounded up to 5 s): about $0.35–0.42 (₹31–37) plus the voice-over (~₹1). That's under 50 credits (~₹50 at the Starter price) but thin; recheck when plan prices per credit are final.
- **Translations take about 15 minutes** (fal says each lip-sync request takes ~12 minutes; pieces run at the same time).
- **Lip-sync pieces may show a small jump** where two pieces meet (each is lip-synced on its own). B-roll cutaways often cover the body's joins. If it bothers you, LatentSync on fal ($0.20 per video up to 40 s, no 10 s limit) could re-voice the whole clip at once: not built, not tested.
- **A new voice-over much longer than the original** makes the presenter loop (after slowing down by up to 35%). Keep translations about as long as the original (the time line in the dialog helps).
- **Share links are public:** anyone who has the link can watch the finished videos, so share it only with people you trust. The video files themselves were already public addresses with long random names (R2 public bucket); **Stop sharing** turns off the page, but someone who saved a video's own address can still open that file until the ad is deleted.
- **Deleting an ad can't be undone** and gives no credits back. If R2 can't delete a folder right then, the ad still disappears and the server log names the folder (the files are no longer linked from anywhere).
- **Library limits:** at most 240 ads on one page (use filters or search beyond that). Search looks at ad names and hook text, not scripts.
- **The A/B pack CSV is a reference sheet, not Meta's bulk-import file:** Ads Manager's bulk import (Export → edit → Import) has many columns of its own (campaign, ad set, page…). Upload the videos, then copy each row's ad name and hook text from our CSV. The columns are chosen so they map onto that import easily.
- **A/B pack size:** the ZIP isn't ZIP64, so a pack must stay under 4 GB (10 ads × 3 formats is about 0.5 GB). A slow connection gets 300 seconds (`maxDuration`) before the server stops sending.
- **More variations reuse the ad's settings:** the new ads use the presenter, voice, caption style and formats of the main ad. If its presenter or voice was removed since, making variations fails with a message (make a new ad instead).
- **Ads made before Prompt 30** have no saved caption lines, so they show no "Edit captions" button (their next render saves them).
- **Emoji style shows pictures, not font emoji:** FFmpeg's subtitle engine can't draw colour emoji, so emoji typed into a caption are removed and the Emoji style lays PNGs over the video. A new emoji needs a row in `emojiRules` + `npm run emoji` (in `/worker`; uses Microsoft Edge headless).
- **Hindi text measuring is approximate** (opentype.js doesn't fully shape Devanagari): Hindi boxes are slightly roomier than needed. Fine in the checked renders.
- **Presenter faces must be checked by a person before `--publish`.** The prompt rules out famous faces, but an image model can still produce someone who looks like a real person by chance. If a face reminds you of anyone known, remake it (`--only=<slug> --force`). Never add a real person's photo without a signed consent document (`consent_document_key`).
- **The two fal models for presenters were chosen on 2026-12-18:** Wan 2.2 (cheaper per clip in the past) is being removed from fal on 2027-01-04, and Kling's shortest clip is 5 s ($0.21). If fal changes prices or removes LTX 0.9.8, update `src/lib/presenter-generation.ts`.
- **Speaking speeds are estimates** (`config/scripts.ts`: English 2.5, Hindi 2.3, Hinglish 2.4 words per second). Once real AI voices are connected, time a few voice-overs and adjust them: the length warnings and the writer's word targets both use them.
- **Scripts are free (no credits)**: each "Write scripts" costs us a tiny fraction of a cent on OpenRouter. They are rate-limited per user and IP (see "Abuse protection").
- **`fal-ai/flashtalk` is retired** (deprecated on fal; replaced by H3 Max Lip Sync 480p on 2026-12-24, see "AI model catalog"). Its row stays switched off because old jobs point to it. Old Standard ads whose presenter step failed can use **Retry**: it uses the new model.
- **Ads stop at "Assembly — waiting" until a render worker runs** (on your computer: `cd worker && npm run dev`; in production: Railway). The task's input shape is `RenderTaskInput` (`src/lib/generation-inputs.ts`, `version: 1`): change it together with `/worker`.
- **The worker reuses app files** (`src/lib/brand-kit.ts`, `uploads.ts`, `generation-inputs.ts`, `config/brand-kit.ts`) through esbuild. Keep those files free of Next.js / server-only imports, or the worker build breaks. A change there needs a worker redeploy too (Railway watch paths include `src/lib/**` and `config/**`).
- **No music until you upload tracks** to R2 (`music/<mood>.mp3`). Only use music you have the rights to use in ads.
- **The worker's fonts are files in the repo** (`worker/assets/fonts`, ~3.6 MB, OFL): a new brand-kit caption font needs its file there and a line in `worker/src/render/fonts.ts` (the worker won't type-check without it).
- **Advancing an ad after a webhook is best-effort** (`after()` runs once the answer is sent). If it is lost, the 5-minute cron moves every ad still being made. Without the cron (e.g. on your computer), presenter clips wait until the next fal webhook of the same ad.
- **The model inputs were checked on fal on 2026-12-18** (presenter: `image_url` + `audio_url`; Kling 3.0: `start_image_url`, `duration` "3"–"15" as text, `generate_audio: false`). If fal changes them, update `src/lib/generation-inputs.ts` (its tests say what each model gets).
- **The time left is an estimate** (`typicalStageSeconds` in `config/generation.ts`). After the first real runs, set them to what fal actually takes.
- **Drafts are `ad_projects` rows** with status `draft` (choices in `settings`). The database rows of a started ad (`ad_variants`) are written only by the server (admin client) so users can't set their own status or watermark. Old drafts stay until deleted: add a clean-up (e.g. drafts untouched for 60 days) when the table grows.
- **The draft id goes into the address with `window.history.replaceState`** (Next.js 16 keeps its router in sync), so saving a draft never reloads the page.
- **`touch:` means "phone, tablet or touch screen"** (narrower than 1024 px, or a touch screen of any size). The same rule in JavaScript is `handheldQuery` in `src/lib/video-in-view.ts`: change both together.
- **Never import a plain text (like a list of classes) from a `"use client"` file into a server page:** the page gets a reference instead of the text, without any error. The filters of `/admin/jobs` had no styling because of this; their classes now live in `src/components/admin/select-class.ts`.
- **`npm run typecheck`** runs `next typegen` first, because Next.js 16 generates some types (like `LayoutProps`) automatically.

---

## 9. Change log (newest first)

### 2026-12-24 — Top-10 item 6: download your data and delete your account

- **Request:** fix the next item in LAUNCH.md's top 10 (item 6: Settings said deleting an account was "coming soon"; DPDP needs erasure and a copy of one's data).
- **Built:**
  - Migration `20261224153230_account_deletion.sql`: `workspaces.closed_at` and `delete_account()` (checks, delete or close each workspace, audit row; service role only). Pushed to development.
  - `src/server/account-deletion.ts` (`deleteAccount()`, `hasPaymentRecords()`), `deleteWorkspaceFiles()` in `src/lib/r2.ts` (only a real workspace id).
  - Data export: `src/lib/account-export.ts` (which files, their names), `src/server/account-export.ts` (the rows), route `src/app/api/account/export/route.ts` (ZIP stream, `account.json` last), rate limit `export` in `config/limits.ts`.
  - Settings: new "Your data" section (download link + `DeleteAccount` dialog), action `deleteMyAccount`, page `/account-deleted` (`siteConfig.auth.deleted`), words in `config/account.ts`. Removed "deleting your account … coming soon".
  - Admin: "Delete account" on `/admin/users` (`adminDeleteAccount`, `DeleteAccountControls`).
  - Legal templates: Privacy Policy (self-service download / delete, what is kept and why) and Refund Policy (deleting your account loses unused credits). For the lawyer to check.
  - Fixed in passing: on phones a long email made the Settings page scroll sideways; values now wrap.
  - Changelog entry "Download or delete your data"; LAUNCH.md item 6 ticked; CLAUDE.md "Account data rules".
- **Tests:** SQL `account_deletion.test.sql` (19 checks, added to `db:test`), unit tests (export files, deletion order and errors, Settings and admin actions, R2 helper), e2e `e2e/account.spec.ts` (runs on GitHub Actions).
- **Checked in a real browser** (production build, development database): a new account downloaded its ZIP (200, `application/zip`, contains `account.json`), the delete button stayed off until the email was typed, the deletion removed the profile, workspace and sign-in, `/app` then asked for sign-in; no sideways scroll at 360 / 390 / 768 / 1280 px; no console errors. Test accounts were deleted afterwards.
- **Production:** `npx supabase db push --db-url "…"` (step 1b of "Going live"). No new env variables, no new paid service.
- **Files:** new `supabase/migrations/20261224153230_account_deletion.sql`, `supabase/tests/account_deletion.test.sql`, `config/account.ts`, `src/server/account-deletion.ts` + test, `src/server/account-export.ts`, `src/lib/account-export.ts` + test, `src/app/api/account/export/route.ts`, `src/app/(marketing)/account-deleted/page.tsx`, `src/components/settings/delete-account.tsx`, `src/components/admin/delete-account-controls.tsx`, `e2e/account.spec.ts`; changed `src/lib/r2.ts` + test, `src/app/(dashboard)/app/settings/{page,actions}.tsx/ts` + test, `src/app/admin/users/{page,actions}.ts(x)`, `src/app/admin/admin-actions.test.ts`, `src/components/dashboard/skeletons.tsx`, `config/{site,limits,changelog}.ts`, `config/legal/{privacy,refunds}.ts`, `src/lib/supabase/types.ts`, `package.json`, `CLAUDE.md`, `LAUNCH.md`, this file.

### 2026-12-24 — Top-10 item 5: the contact form really sends

- **Request:** fix the next item in LAUNCH.md's top 10. Item 2 (payments) was put off by the owner (when it's built: pay each month, no auto-renew; Vercel Pro later). Items 3 (real demo videos) and 4 (legal details, lawyer) need the owner, so this did the code part of item 5: the `/contact` form lost every message. The domain part waits for the domain.
- **Built:**
  - Migration `20261224143545_contact_messages.sql`: table `contact_messages` (name, email, company, topic, message, status, time; no IP), RLS on, server only (no grants to `anon` / `authenticated`). Pushed to development.
  - `src/server/contact.ts`: `sendContactMessage()` (zod re-check, hidden trap field, `contactSlowDown()` per IP and sender address, save, email to `ADMIN_EMAIL` with Reply-To after the response), the email, and the admin list / status helpers. `contactLimits` in `config/limits.ts`; the "slow down" text in `src/lib/rate-limit.ts`.
  - `/contact`: the form calls the server action `submitContact`, shows "Sending…", the error (and a toast) if it fails, and keeps the trap field hidden from people and screen readers.
  - `/admin/messages` (+ `adminNav` "Contact messages"): read, reply by email, mark done (logged).
  - Fixed in passing (also in `sendFeedback()`): the admin email used to be built before the response, so a missing `ADMIN_EMAIL` turned an already-saved message into an error. It is now built inside `after()` and only logged. `npm run prod:env-check` now warns when `ADMIN_EMAIL` is empty (admins via `ADMIN_EMAILS` only), because those emails would go nowhere.
- **Tests:** `src/server/contact.test.ts` (saved then emailed, server re-check, trap field, limits, save failure, email failure, missing `ADMIN_EMAIL`, HTML escaping), `production-env.test.ts`, `security.test.sql` (49 checks: users and visitors can't read or write `contact_messages`), new end-to-end test `e2e/contact.spec.ts` (fills the form, finds the saved row and the fake email; runs on GitHub Actions).
- **Checked in a real browser** (production build): empty form shows the errors, a filled form shows the thank-you, the row was saved, no console errors, no sideways scroll at 360 / 1280 px. The test rows were deleted afterwards. Locally `.env.local` has no `ADMIN_EMAIL`, so the email part was only logged (as designed).
- **Production:** `npx supabase db push --db-url "…"` (step 1b of "Going live"); make sure `ADMIN_EMAIL` is set. No new env variables, no new paid service.
- **Files:** new `supabase/migrations/20261224143545_contact_messages.sql`, `src/server/contact.ts` + test, `src/app/(marketing)/contact/actions.ts`, `src/app/admin/messages/{page,actions}.ts(x)`, `e2e/contact.spec.ts`; changed `src/components/marketing/contact-form.tsx`, `src/app/(marketing)/contact/page.tsx`, `src/lib/validation/contact.ts`, `config/{limits,admin}.ts`, `src/lib/rate-limit.ts`, `src/server/{rate-limit,feedback,admin-audit}.ts`, `src/components/admin/feedback-actions.tsx`, `src/lib/production-env.ts` + test, `src/lib/supabase/types.ts`, `supabase/tests/security.test.sql`, `e2e/helpers/services.ts`, `CLAUDE.md`, `LAUNCH.md`, this file.

### 2026-12-24 — Standard presenter: FlashTalk → H3 Max Lip Sync (480p)

- **Request:** replace `fal-ai/flashtalk` (deprecated on fal) with a new Standard presenter model.
- **Checked on fal (2026-12-24):** FlashTalk's page says "This endpoint is deprecated. This model is no longer supported." H3 Max Lip Sync (`minimax/h3-max/lip-sync/image-to-video`, no `fal-ai/` prefix) is live: $0.05/s at 480p ($0.08 768p, $0.16 1080p), ×1.2 for audio over 15 s; inputs `image_url`, `audio_url` (**at least 5 s**), `resolution` (`480P` | `768P` | `1080P` | `2K`, default 768P), `enable_transcription`, `seed`, `enable_safety_checker`; output `video.url` + `duration`. Its landing page says audio over 15 s is cut, its API page says up to 15 minutes (not settled: test a 30 s ad). Portrait output isn't described ("the supported aspect ratio nearest the image"). Also compared: VEED Fabric 1.0 ($0.08/s at 480p), Kling AI Avatar v2 Standard ($0.0562/s, already HD).
- **Decided with the owner:** H3 Max at 480p; Standard stays at 200 credits (50 per extra hook). Our cost per 20 s Standard ad: ~₹164 (was ~₹111); revenue ₹167–200, so the Agency plan's margin is thin.
- **Built:**
  - Migration `20261224134852_standard_presenter_h3.sql` (pushed to development): adds the `h3-max-lip-sync-480p` row, moves the Standard preset to it, switches `flashtalk` off (kept: old jobs point to it). `scripts/seed-models.ts` has the same values, so the seed finds no differences on a fresh database (CI) or in production.
  - `src/lib/generation-inputs.ts`: H3 is sent `resolution: "480P"`; `presenterAudioMinSeconds()` (5.5 s for H3) and `presenterBilledSeconds()` (cost estimate: at least 5.5 s, ×1.2 over 15 s).
  - Short voice-overs (most hooks) are padded: `src/lib/mp3-pad.ts` adds silent MP3 frames (no re-encoding; drops the Xing/Info length frame and tags so the new length is read). `src/server/presenter-audio.ts` saves the copy as `jobs/<job id>/voice-padded.mp3` and `advanceAd()` sends it to H3. The ad keeps the original voice-over and the worker cuts the clip to its length, so the silence never shows; if padding can't run, the original is sent (H3 refuses it → refund, "Needs retry").
  - Changelog entry `2026-12-24-standard-presenter`.
- **Checked with real FFmpeg:** padded MP3s (MPEG-1 32 kHz mono CBR, 44.1 kHz stereo VBR, MPEG-2 24 kHz) decode with no errors at the new length; the speech is unchanged (same peak level) and the added part is silent (−91 dB).
- **Files:** new `supabase/migrations/20261224134852_standard_presenter_h3.sql`, `src/lib/mp3-pad.ts` + test, `src/server/presenter-audio.ts` + test; changed `scripts/seed-models.ts`, `src/lib/generation-inputs.ts` + test, `src/server/orchestrator.ts` + test, `config/changelog.ts`, `CLAUDE.md` (§4, §5), `LAUNCH.md`, this file.
- **Production:** `npx supabase db push --db-url "…"` (step 1b of "Going live"), then `npm run prod:seed-models` (no `--overwrite` needed). No new env variables, no new paid service (still fal).
- **CI fix:** the first push failed the end-to-end job. A fresh database's `flashtalk` row (switched on by an old migration) made the seed stop ("The database differs from this file"). The migration above fixed it.
- **Not yet tested with a real fal call** (costs money): make one Standard ad of each length after deploying and check the framing and lip-sync.

### Prompt 48 — 2026-12-24 — Beta program, launch checklist, top-10 review

- **Request:** prepare for beta: an in-app feedback widget (text + screenshot, saved to the database, emailed to the owner), a public `/changelog`, a "What's new" popup, beta invite codes with extra credits, referrals (both get 200 credits after the friend's first ad), and a launch checklist in `LAUNCH.md` (legal pages, payments, moderation, spending alerts, backups, support email, demo videos). Then review the whole project and list the top 10 improvements before the public launch. Update the documentation.
- **Built:**
  - Feedback: account menu → "Send feedback" dialog (message + optional screenshot via the uploader, new upload kind `feedbackScreenshot`), `src/server/feedback.ts` (checks, saves with the admin client, emails `ADMIN_EMAIL` after the response), `/admin/feedback`, rate limit `feedback`.
  - Changelog: `config/changelog.ts`, `/changelog` (footer + sitemap), "What's new" popup in the app layout (`profiles.whats_new_seen`), account menu → "What's new".
  - Invite codes: `/admin/invites` (make, turn on / off, logged), `/invite/<code>` link (cookie until onboarding), Billing → "Have an invite code?" (rate limit `redeem`), `redeem_invite_code()`.
  - Referrals: `/app/referrals` ("Invite friends"), `/r/<code>`, recorded at onboarding (`record_referral()`), rewarded after the friend's first finished ad from the render callback (`reward_referral()`, once, max 25 per workspace).
  - New ledger type `bonus` (never expires, keeps the trial's limits); `expire_credits()` and the monthly summary count it; billing history and credit lists show it.
  - `LAUNCH.md`: the launch checklist and the top-10 review.
- **Decided:** bonus credits don't end the free trial's limits (otherwise a referral would unlock unwatermarked HD ads for free); an admin `grant` still does. One invite code per workspace. Referral rewards only for new people who got the free trial.
- **Files:**
  - New: `supabase/migrations/20261224081917_bonus_credit_type.sql`, `…081934_beta_program.sql`, `supabase/tests/beta.test.sql`, `config/beta.ts`, `config/changelog.ts`, `src/lib/beta.ts` + test, `src/server/{feedback,invites,referrals,beta-links}.ts`, `src/app/(dashboard)/app/beta-actions.ts`, `src/app/(dashboard)/app/referrals/page.tsx`, `src/app/(marketing)/changelog/page.tsx`, `src/app/invite/[code]/route.ts`, `src/app/r/[code]/route.ts`, `src/app/admin/{feedback,invites}/{page,actions}.ts(x)`, `src/components/beta/{feedback-dialog,whats-new-dialog,copy-referral-link}.tsx`, `src/components/billing/redeem-invite.tsx`, `src/components/admin/{feedback-actions,invite-admin}.tsx`, `LAUNCH.md`.
  - Changed: `config/{admin,analytics,app,billing,commands,limits,pricing,site}.ts`, `src/lib/uploads.ts`, `src/app/api/uploads/route.ts` (comment), `src/server/{account,admin-audit,dashboard,notifications,renders}.ts`, `src/app/(auth)/onboarding/actions.ts` + test, `src/components/auth/signup-content.tsx`, `src/app/(dashboard)/app/layout.tsx`, `src/app/(dashboard)/app/billing/page.tsx`, `src/components/dashboard/{user-menu,app-top-bar,nav-icons,skeletons}.tsx`, `src/app/sitemap.ts`, `supabase/tests/security.test.sql`, `src/lib/supabase/types.ts`, `package.json` (`db:test`), `CLAUDE.md`, this file.
- **New env variables:** none. **Paid services:** none.
- **Migrations:** pushed to the development database. Production: `npx supabase db push --db-url "…"` (step 1b of "Going live").
- **Verified:** format, lint, typecheck, build, unit tests, worker typecheck + tests, `beta.test.sql` (37) and `security.test.sql` (45) on the development database.

### Prompt 47 — 2026-12-24 — Production deployment guide

- **Request:** prepare the production deployment and guide click by click: Supabase production project (migrations, sign-in providers, redirect URLs, seed models / voices / presenters), Vercel (import, env vars, cron for `/api/cron/sync-jobs`, domain, `NEXT_PUBLIC_APP_URL`), Railway (the worker's Dockerfile, env vars, 1 instance, health check), R2 (production bucket, public file domain, CORS), webhook URLs, Resend domain (SPF / DKIM), Sentry / PostHog production keys, spending alerts on fal and Prodia, a smoke-test checklist. Update the documentation.
- **Decided with the owner:** Vercel's free Hobby plan for now (a private beta; Pro before taking payments) and no domain yet (it comes later, with its own section).
- **Checked (2026-12-24):** Vercel Hobby runs crons once a day only and is for non-commercial use; Railway health checks need an HTTP answer on `PORT` and keep running after the deploy, Railway's config files are deprecated (dashboard settings instead), Hobby $5 a month; fal's spending alerts / locks must be enabled by fal support; Prodia's docs describe no spending limit.
- **Built:**
  - Worker `GET /health` (`worker/src/health.ts`: 200 while the loop runs, 503 when silent for 2 minutes) for Railway's health check, on `PORT`.
  - Worker job check (`worker/src/sync-jobs.ts`): with `CRON_SECRET` it calls `/api/cron/sync-jobs` every 5 minutes, the job Vercel's free plan can't run. `vercel.json`: the 3 crons daily (sync-jobs as a backup) and region Mumbai (`bom1`).
  - `npm run prod:env-check` (`src/lib/production-env.ts`): production rules (public https addresses, no tunnel / test switches, an admin, values copied from development, warnings for missing email / bot check / Sentry / PostHog and the r2.dev address). `prod:seed-models`, `prod:voices-seed`, `prod:presenters-generate` read only `.env.production.local`.
- **Docs:** "Going live (production) — step by step" (section 4: steps 0–10, costs, the smoke-test checklist, "Later: moving to Vercel Pro", "Later: when you buy a domain" with DNS, R2 file domain, Resend SPF / DKIM / DMARC and Supabase SMTP), `worker/README.md` (Railway steps), the job check notes, gotchas, CLAUDE.md "Deployment rules".
- **Files:**
  - New: `worker/src/health.ts` + test, `worker/src/sync-jobs.ts` + test, `src/lib/production-env.ts` + test.
  - Changed: `worker/src/{env,index,worker}.ts`, `worker/.env.example`, `worker/README.md`, `vercel.json`, `scripts/check-env.ts`, `package.json` (4 `prod:` scripts), `src/app/api/cron/sync-jobs/route.ts` (comment), `CLAUDE.md`, this file.
- **New env variables:** worker only, optional: `CRON_SECRET` (the app's value), `SYNC_JOBS_EVERY_MINUTES` (default 5), `PORT` (Railway sets it). None for the app.
- **Paid services:** none added. The guide lists the plans and their prices; Vercel Pro (about $20 a month) is needed before charging customers.
- **Verified:** format, lint, typecheck, build, unit tests, worker typecheck + tests, the built worker run locally (health check 200, timer started), `prod:env-check` refusing a missing file and flagging copied values.

### Prompt 46 — 2026-12-24 — Security review

- **Request:** act as a security reviewer: RLS on every table (try reading another workspace's data), service-role key never in the browser, API routes check sign-in and membership, webhook signature + idempotency, SSRF in product import, upload type / size limits, signed URL expiry, rate limits, admin protection, security headers (CSP, HSTS, X-Frame-Options), `npm audit`. Report: issue, risk level, fix. Update the documentation.
- **Fixed:**
  - **(High)** Users could change a started ad's settings and status, and edit or add its versions (script, hook, tier), straight through the database API. A "Retry" would then re-make it without the content check, at the wrong price, with an unchecked end card. Now versions are server-only, a trigger lets users only rename / share a started ad (status only by the server, deleting through the app), and new ads start as drafts.
  - **(Medium)** A product photo or logo could point at another team's file name (render names are visible on share pages): it would show in your ads, and deleting the photo deleted their file. The database now requires the team's own folder.
  - **(Medium)** The brand kit's end-card words (name, button text, website, Instagram) reached finished videos without the content check. They are now checked with the script when an ad starts.
  - **(Medium)** No security headers. Added CSP, HSTS, `X-Frame-Options: DENY`, `nosniff`, Referrer-Policy, Permissions-Policy, COOP; removed `X-Powered-By`.
  - **(Low)** Reports could be inserted directly, skipping the per-visitor limits. Now only `file_ad_report()`.
  - **(Low)** Saving a product, editing captions and saving a creative used the text model (content check) without a rate limit. Now `slowDownFor("script")`.
- **Checked, already safe:** RLS on all 28 tables (cross-team test), no secret in browser files (scan of the build), API routes, webhooks (signed tokens, fal ED25519 + 5-minute window, constant-time compares, idempotent), SSRF guard, upload limits, 5-minute upload links, admin protection, safe redirects after sign-in, moderation refusing when the checker is down.
- **Accepted:** `'unsafe-inline'` in the CSP (needed by Next.js with cached pages); `npm audit` 6 high in `domutils` inside the email tools (not reachable; the only "fix" downgrades React Email and PostHog). Worker: 0.
- **Files:**
  - New: `supabase/migrations/20261224055255_security_hardening.sql` (pushed), `supabase/tests/security.test.sql`, `src/lib/security-headers.ts` + test.
  - Changed: `next.config.ts`, `src/app/(dashboard)/app/create/draft-actions.ts` + test, `src/lib/brand-kit.ts` + test, `src/app/(dashboard)/app/ads/[adId]/actions.ts`, `src/app/(dashboard)/app/images/actions.ts`, `src/app/(dashboard)/app/products/actions.ts`, `config/limits.ts` (comment), `supabase/tests/brand_kits.test.sql` + `products.test.sql` (file names in the team's folder), `package.json` (`db:test`), `CLAUDE.md` ("Security rules"), this file.
- **New env variables / packages / paid services:** none.
- **Verified:** format, lint, typecheck, build, 721 unit tests, worker 53 tests, the new SQL test (40 checks) plus 13 related SQL test files with the new rules, headers on `npm start`, Lighthouse on `/` (Accessibility / Best Practices / SEO 100, no console errors) and `/login`.

### Prompt 45 — 2026-12-24 — Automated tests: unit, end-to-end (fake providers), GitHub Actions

- **Request:** Vitest unit tests (credit estimation, pricing config, moderation helpers mocked, script duration, SSRF guard, webhook idempotency); Playwright end-to-end tests with provider calls mocked (landing, sign-up with an email code, onboarding, product import, create an ad, webhook marks it done, ad in the library, credits deducted correctly, failed job refunds); npm scripts and a GitHub Actions workflow that runs lint, type-check and tests on every push. Update the documentation.
- **Unit tests (+31, now 99 files / 711 tests):**
  - New `config/pricing.test.ts`. Vitest now also runs `config/**/*.test.ts`.
  - Moderation when the checker is down: `checkText` throws, and the product form refuses and saves nothing.
  - 11 more tricky SSRF addresses (all were already blocked), plus test mode keeps every address check.
  - A failure webhook sent twice refunds once; a repeated webhook at the route gets 200 and moves the ad once.
  - Voice speed and Hinglish timing.
  - New `src/lib/fake-services.test.ts`.
  - Credit estimation, credits and the other requested areas were already covered (see "Automated tests").
- **End-to-end tests:** `e2e/landing.spec.ts` and `e2e/ad-flow.spec.ts` (4 steps, one new user), the fake services (`e2e/fake-services.ts`: fal queue with ED25519-signed webhooks sent twice, OpenRouter, R2, Resend, shop page), `e2e/seed.ts`, helpers, tiny FFmpeg-made fixtures. The app gets one test-only switch, `E2E_FAKE_SERVICES_URL` (`src/lib/fake-services.ts`, wired into the fal client, `providerFetch`, `r2.ts`, `email.ts` and `safeFetch`): only an address on the same machine, refused on Vercel.
- **GitHub Actions** (`.github/workflows/ci.yml`, every push and pull request):
  - Checks: format, lint, typecheck, unit tests, worker typecheck + tests.
  - End-to-end: fresh local Supabase (all 28 migrations), the 20 SQL test files, build, Playwright. A failed run uploads the report.
  - Built on the branch `e2e-tests`. The runs found 4 problems in the tests themselves (cookie banner only with a PostHog key; onboarding boxes ticked before step 3 appeared; a page-transition copy of the library card; the sign-in form briefly rendered twice while the page streams in, which users don't see), then went green: 5 of 5 end-to-end tests, about 20 s for the whole flow.
- **Files:**
  - New: `.github/workflows/ci.yml`, `playwright.config.ts`, `e2e/` (README, 2 specs, fake services, seed, 5 helpers, 4 fixtures), `src/lib/fake-services.ts` + test, `config/pricing.test.ts`.
  - Changed: `src/lib/env.ts`, `src/lib/providers/{fal,http}.ts`, `src/lib/r2.ts`, `src/lib/email.ts`, `src/server/safe-fetch.ts`, 6 test files, `vitest.config.mts`, `package.json` (scripts `test:e2e`, `test:e2e:seed`, `test:e2e:report`; `@playwright/test`), `.gitignore`, `.env.example`, `CLAUDE.md` ("Testing rules"), this file.
- **New env variable:** `E2E_FAKE_SERVICES_URL` (tests only; GitHub sets it; never in `.env.local` or Vercel).
- **New packages:** `@playwright/test` (free, dev only). Paid services: none (GitHub Actions is free for this use).
- **Verified:** format, lint, typecheck, build, 711 unit tests, landing test locally in Edge (flow skipped as designed), and the green GitHub run on `e2e-tests` (both jobs).

### Prompt 44 — 2026-12-24 — Error tracking (Sentry), analytics (PostHog), cookie banner, funnel guide

- **Request:** Add Sentry (web + worker, with source maps, no secrets in reports) and PostHog. Track signup, onboarding_complete, product_imported, script_generated, ad_generate_clicked (tier, variations, credits), ad_ready (render time), ad_failed (model, reason), download, share, upgrade_clicked, template_used. A funnel guide (visit → signup → first ad → paid). A cookie / analytics consent banner. Update the documentation.
- **Sentry:** browser (loads when idle; early errors kept and sent once ready), server (`instrumentation.ts`: every failed request and every `console.error`), a root error page (`global-error.tsx`), the two existing error pages report too, and the render worker (failed tasks with task id / kind / format, failed claims, crashes; a blocked safety check is not reported). No tracing, no replay, no user data, no request bodies or cookies; secrets, signed links, emails and phone numbers are removed from every report (`src/lib/scrub.ts`). Source maps upload during `npm run build` when the token is set, then are deleted from the build. The worker's map ships in its image (`--enable-source-maps`).
- **PostHog:** page views in the browser only after "Accept analytics"; 11 product events plus `payment_completed` (the funnel's "paid" step) sent by the server with `track()`, only for people whose answer is "granted"; our user id, never the email. `ad_ready` / `ad_failed` are sent once per outcome (`analytics_once` table); `ad_ready` has `order` (first / more) so render time isn't counted from the first click for hooks added days later. Every address in an event keeps only campaign tags; feature flags, autocapture, replay, surveys and heatmaps are off. Signing out makes the browser forget the person.
- **Cookie banner:** bottom of every page until answered (only when the PostHog key is set), "Accept analytics" / "Only necessary" the same size, 44 px buttons on touch, above the phone tab bar in the app; "Cookie settings" in the footer and Settings. The answer lives in a cookie (180 days) and in the profile. "Only necessary" deletes PostHog's cookie and data. Privacy Policy section 10 (Cookies) rewritten to say all this.
- **Funnel guide:** "Error tracking and analytics" in section 6 (also Sentry and PostHog setup, step by step, and more useful insights).
- **Checked by hand:** a test error from the worker sent to a fake Sentry on this computer: email, signed-link signature, JWT and API key all arrived as `[Filtered]`. The banner at 360 / 390 / 768 / 1280 px (no sideways scroll, 44 px buttons), accept → reload → "Cookie settings" → "Only necessary" (only `analytics_consent=denied` left). A visit with an email in the address, sent to a fake PostHog: the email appeared nowhere. This check found and fixed two leaks: PostHog also sends the address as `$session_entry_url` / `$initial_current_url`, and in its feature-flag request. Lighthouse on `/` with the banner showing: Accessibility / Best Practices / SEO 100 / 100 / 100 (three runs; see "Good to know" about a 92 while OneDrive was busy). Home page JavaScript unchanged (322 KB gzip; Sentry and PostHog download later).
- **Files:**
  - New: `config/analytics.ts`, `src/instrumentation.ts`, `src/instrumentation-client.ts`, `src/sentry.server.config.ts`, `src/app/global-error.tsx`, `src/app/consent-actions.ts`, `src/components/consent/{consent-banner,analytics-identify}.tsx`, `src/lib/{scrub,sentry-options,monitoring-client,analytics-client,analytics-url,consent}.ts`, `src/server/{analytics,consent}.ts`, `worker/src/monitoring.ts`, `supabase/migrations/20261224011001_analytics.sql`, tests: `src/lib/{scrub,consent,analytics-url}.test.ts`, `src/server/analytics.test.ts`, `supabase/tests/analytics.test.sql`
  - Changed: `next.config.ts` (`withSentryConfig`), `src/lib/env.ts`, `.env.example`, `worker/.env.example`, `worker/src/{env,index,worker}.ts`, `src/app/layout.tsx` (banner), `src/app/error.tsx`, `src/app/(dashboard)/app/error.tsx`, `src/app/(dashboard)/app/layout.tsx` + `src/components/auth/onboarding-content.tsx` (identify), `src/components/marketing/footer.tsx` + `settings/page.tsx` (Cookie settings), `src/app/(auth)/actions.ts` + `auth/callback/route.ts` + `src/server/account.ts` (signup, consent copied at sign-in, sign-out), `onboarding/actions.ts`, `products/actions.ts`, `create/actions.ts`, `create/draft-actions.ts`, `ads/[adId]/actions.ts`, `billing/actions.ts`, the 3 download routes, `src/server/notifications.ts` (ad_ready / ad_failed), `src/server/billing/records.ts` (payment_completed), `config/legal/privacy.ts`, `src/lib/supabase/types.ts`, `package.json` (`db:test`), `CLAUDE.md`, `src/lib/README.md`; tests `notifications.test.ts`, `ads/[adId]/actions.test.ts`
- **Database:** migration `20261224011001_analytics.sql` (already pushed to the linked project): `profiles.analytics_consent` + `analytics_consent_at` (people may update only these two of the new columns), table `analytics_once` (server only).
- **New env variables:** `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT` (Vercel, for source maps), `SENTRY_DSN` (worker). Existing, now used: `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`.
- **New packages:** `@sentry/nextjs`, `posthog-js`, `posthog-node` (app), `@sentry/node` (worker). Paid services: none new (both already in the plan in `CLAUDE.md`; their free plans are enough to start).
- **Verified:** format, lint, typecheck, build, 680 app tests (17 new), worker typecheck + 53 tests, `analytics.test.sql` (9 checks) on the linked database.

### Prompt 43 — 2026-12-23 — Speed and accessibility pass

- **Request:** Improve performance and accessibility: lazy-load videos with posters, next/image everywhere, preconnect to R2, cache marketing pages, code-split heavy dashboard parts (canvas editor, charts), check bundle size, fix all accessibility issues (labels, focus states, contrast, keyboard, alt text, captions on sample videos). Target Lighthouse 90+ on the home page; explain how to run Lighthouse and the scores. Update the documentation.
- **How it was measured:** Lighthouse 13 (mobile and desktop, 3 runs each) on the production build, on this computer; experiments switched single things off to find what costs time (blur filters, glows, masks, videos, JavaScript, animations); bundle bytes counted from the built home page.
- **Before → after (home page, `/`):**

| What                                         | Before             | After                                                    |
| -------------------------------------------- | ------------------ | -------------------------------------------------------- |
| Accessibility / Best Practices / SEO         | 100 / 100 / 100    | 100 / 100 / 100                                          |
| JavaScript (gzip)                            | 377 KB in 23 files | 323 KB in 21 files (−14%)                                |
| Total Blocking Time, mobile, this laptop     | 6,860 ms           | 2,600–5,000 ms (depends on how busy the laptop is)       |
| Performance, mobile, this laptop (4× slower) | 63                 | 56–67 (Lighthouse warns the laptop is too slow for this) |
| Performance, mobile, CPU-calibrated (2×)     | not measured       | 73–81                                                    |
| Performance, desktop, this laptop            | not measured       | 63–78                                                    |
| Largest picture / text on screen (LCP)       | 1.5 s              | 1.4–1.5 s (desktop 0.5 s)                                |
| Layout shift (CLS)                           | 0                  | 0                                                        |

- **Other pages:** Accessibility 100 on `/pricing` (was 99: a heading level was skipped), `/blog` (was 96: grey text too faint on the tinted cards), `/showcase` and the use-case pages (link names didn't match their visible words), plus every other public page; Best Practices 100 everywhere (the navbar's "Features" link led to a missing `/features` page and now goes to `/#features`). Unknown addresses and removed share links now show our own "Page not found" page (it had no `<main>`). Keyboard: a Tab walk through the home page (56 stops) found two tab panels (use cases, languages) that took focus without showing it; every tab panel now shows the focus ring.
- **Not done, and why:** the creative editor (canvas) is the whole page it sits on, so it stays a normal import (route splitting already keeps it out of every other page; Next's docs advise lazy-loading only what isn't visible at first). Admin charts are a small hand-made component with no chart library, already split per page. Splitting home sections into separate streamed parts made the page jumpy and would hide them without JavaScript: reverted. `content-visibility` for lower sections: no clear gain, not used.
- **Files:**
  - New: `src/lib/public-env.ts`, `src/lib/poster.ts`, `src/components/ads/media-preconnect.tsx`, `src/components/dashboard/command-palette-body.tsx`, `src/components/motion/motion-features.ts`, `src/app/not-found.tsx`, `public/showcase/*.vtt` (12), `src/lib/product-url.test.ts`, `src/lib/sample-media.test.ts`
  - Changed: `next.config.ts` (images), `src/app/globals.css` (colours, `glow-blob`, `animate-rise`, `glass`), `src/lib/env.ts`, `product-url.ts`, `first-ad.ts` (+ test), `supabase/client.ts`; `config/site.ts`, `config/showcase.ts`, `config/landing.ts`; the `/app`, `/admin` and share page layouts (`MediaPreconnect`); `src/app/(marketing)/pricing/page.tsx`, `src/app/(dashboard)/app/products/page.tsx`, `src/app/design/design-showcase.tsx`; components in `marketing/` (hero, navbar, lazy-video, video-wall, showcase gallery + player, demo card, language switcher, use-case tabs, pricing plans, mobile menu, phone frame, tier badge, final CTA, free-trial callout, how it works), `motion/` (provider + all animated helpers), `ads/library-card`, `auth/`, `brand-kit/brand-kit-preview`, `create/` (wizard, progress, product, style), `dashboard/` (command palette, empty state, uploader), `images/` (gallery card, set form, creative editor), `presenters/presenter-card`, `products/product-editor`, `templates/template-card`, `ui/tabs` (focus ring on panels); `CLAUDE.md`, `src/lib/README.md`, `src/components/motion/README.md`
- **New env variables / packages / paid services / database changes:** none. Note: `next/image` resizing on Vercel is counted in Vercel's usage (see "Speed and accessibility").
- **Verified:** format, lint, typecheck, build, 663 app tests (6 new); Lighthouse on 13 public pages; a keyboard Tab walk through the home page.

### Prompt 42 — 2026-12-20 — Mobile pass (360, 390 and 768 px)

- **Request:** Audit every page at 360 px, 390 px and 768 px widths. Fix overflow, tap targets (min 44 px), sticky bottom actions in the wizard, mobile video players, bottom sheets instead of dialogs on mobile, and slow-network behaviour (show progress, avoid autoplaying many videos on mobile data: play only the one in view). Give a before/after list. Update the documentation.
- **How it was measured:** a script opened 43 pages (marketing, sign-in, share page, the app, all 7 wizard steps, admin) in Chromium as a touch phone / tablet at the three widths and measured each page's width and the real tappable size of every button, link and field, before and after.
- **Before → after:**

| What                                                  | Before                                                              | After                                                                                                |
| ----------------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Tap targets under 44 px, 43 pages at 360 px           | 820 of 1,183                                                        | 0 of 1,221                                                                                           |
| … at 390 px                                           | 838 of 1,209                                                        | 0 of 1,221                                                                                           |
| … at 768 px                                           | 900 of 1,332                                                        | 0 of 1,351                                                                                           |
| Sideways scrolling                                    | the wizard was up to 16 px too wide while a step slid in            | none on any page                                                                                     |
| Dialogs on phones                                     | floating in the middle, 16 px from the edges, small ✕               | bottom sheets, full width, buttons always in view, above the keyboard                                |
| Long dialogs                                          | some could be higher than the screen                                | all scroll inside, buttons stay                                                                      |
| Wizard: Back / next                                   | a small Next button at the right of a half-empty bar                | main button fills the bar, in view at the top, middle and end of all 7 steps                         |
| Wizard: Review                                        | Generate greyed out, the reason further up the page                 | the reason is in the bar                                                                             |
| Wizard: script length bar on phones                   | two rows with "Copy script", covering the text                      | one thin row; "Copy script" above it                                                                 |
| Wizard: recommended presenters on phones              | 3 cards of about 100 px, names cut to "M…"                          | wider cards, swipe sideways                                                                          |
| Preview videos playing at once: showcase (phone)      | 10 (3 off screen), 987 KB of video                                  | 1, 230 KB                                                                                            |
| … home page                                           | 9 (3 off screen), 489 KB                                            | 1, about 250 KB                                                                                      |
| … use-case page / templates / wizard quality examples | 4 / 3 / 3                                                           | 1 / 1 / 1                                                                                            |
| Data saver or 2G                                      | data saver: pictures only; 2G: all videos                           | pictures only for both                                                                               |
| My ads: tapping an ad                                 | started downloading its video just before leaving the page          | only opens the ad                                                                                    |
| Video players                                         | a black or still picture while loading, nothing said when it failed | "Loading video…", "Slow connection…", "Try again"; one at a time; no early download on slow networks |
| Tapping a link on a slow network                      | nothing happened until the page came                                | a thin line at the top at once, words after 6 seconds                                                |
| No internet                                           | saving just failed                                                  | "You're offline…" until it is back                                                                   |
| Uploads                                               | "45%"                                                               | "1.2 MB of 4 MB", a note when it takes long                                                          |
| A page that fails to load                             | plain white "This page couldn't load"                               | our own page with "Try again"; the app's menu stays                                                  |

- **Fixed on the way:** the two filter menus on `/admin/jobs` had no styling at all (22 px high); "Main photo" covered "Use" on small product photos; presenter pictures now zoom under the mouse as the polish pass said.
- **Files:**
  - New: `src/lib/video-rules.ts` (+ test), `video-in-view.ts`, `use-connection.ts`, `use-keyboard-inset.ts`; `src/components/ads/video-player.tsx`; `src/components/motion/navigation-progress.tsx`; `src/components/dashboard/connection-toasts.tsx`, `load-error.tsx`; `src/components/admin/select-class.ts`; `src/app/error.tsx`, `src/app/(dashboard)/app/error.tsx`
  - Changed: `src/app/globals.css` (`touch:` variant, the loading line), `src/app/layout.tsx`, the `/app` and sign-in layouts; `src/components/ui/` (button, dialog, dropdown-menu, input, select, slider, switch, tabs); `lazy-video.tsx`; components in `admin/`, `ads/`, `billing/`, `brand-kit/`, `create/`, `dashboard/` (incl. `skeletons.tsx`, `uploader.tsx`), `images/`, `legal/`, `marketing/`, `presenters/`, `products/`, `scripts/`, `voices/`; admin pages, contact, blog post, share page, product page, `/design`; `CLAUDE.md`, `DOCUMENTATION.md`, `src/lib/README.md`
- **New env variables / packages / paid services / database changes:** none.
- **Verified:** format, lint, typecheck, build, 657 app tests (7 new). In Chromium with the built app, the real database and a temporary test user: the page audit at the three widths (0 small targets, no page wider than the screen; the tablet logo fixed last was re-measured on 6 pages), 12 dialogs at 360 and 768 px, a sheet moving up by a simulated 300 px keyboard, the wizard bar on all 7 steps, the number of playing videos on 9 pages while scrolling, data saver and 2G (no video downloaded), a computer (all visible previews still play), reduced motion (none play), a slow link, offline and back online, a slow and a missing video with "Try again". The test user, its workspace and trial claim were deleted; its `audit_log` rows stay, because that table can't be changed by design.
- **Not checked:** a real phone (the widths were simulated in Chromium): please try the bottom sheets with the on-screen keyboard on an iPhone and an Android phone. Presenters and voices in the test were made up, because there are none in the database yet.

### Prompt 41 — 2026-12-20 — Polish pass

- **Request:** A polish pass across the whole app: page transitions, hover micro-interactions, skeleton loaders that match real layouts, optimistic UI for likes / renames / deletes, toast messages for every action, confetti when the first ad finishes, animated number counters for credits, a command palette (Ctrl / Cmd + K), keyboard shortcuts in the wizard, consistent spacing and typography. Respect reduced motion. List every improvement. Update the documentation.
- **Done (every improvement):**
  - **Page transitions:** every app, admin, marketing and sign-in page fades in; opening an item slides forward, "back" links slide back; sidebar, top bars, phone tab bar and toasts stay still; content fades in when its placeholder goes.
  - **Hover and press:** cards lift with a soft glow and their picture zooms slightly (ads, templates, presenters, products, gallery, plans, credit packs, drafts, setup checklist, admin tiles); buttons press in; sidebar icons grow and the current page has a gradient line; the heart pops; tabs on the phone react to a tap; back arrows and the credit coin move a little.
  - **Placeholders:** new ones shaped like the real page for home (5 parts), My ads, an ad, the wizard, products, a product, presenters, templates, image studio, creative maker, brand kit, billing (balance, plans, history) and settings. They say "Loading…" to screen readers.
  - **Instant changes with undo:** renaming an ad, deleting ads / products / images / brand kits, removing a logo (likes, drafts and email switches already were; they now also survive a lost connection).
  - **Messages added:** favourite added / removed, draft deleted, draft saved (Ctrl + S), workspace switched, ad duplicated, ad / product / image / brand kit deleted, brand kit created, logo saved / removed, photo added, scripts ready, hook rewritten, ad started, retry started, version ready, version failed, A/B pack and image downloads, signing out. Toasts moved from the bottom to the top: at the bottom they covered the phone tab bar and the wizard's and brand kit's button bars.
  - **Confetti** for a workspace's first finished ad (our own small canvas, no package), once, with a message.
  - **Counting credit numbers:** top bar, home chart, Billing balance (both now live), Review (price and what is left), More variations, pricing calculator.
  - **Command palette** and a Search button; `/app/products?add=1` opens "Add a product".
  - **Wizard shortcuts** with a list and an off switch. Ctrl + Enter on Review never spends credits.
  - **Spacing and typography:** one page title, section heading, "View all" link, back link and filter button for all pages; the creative maker got a back link; gallery cards look like the other cards; admin headings follow the same sizes.
  - **Reduced motion:** a safety net in `globals.css` for everything CSS animates, the missing rules on spinners added, no smooth scrolling in the wizard, no counting, no confetti.
  - **Fixed on the way:** "photos" was cut in the middle of the word in the wizard's "New product?" box on phones.
- **Files:**
  - New: `config/commands.ts`; `src/components/dashboard/command-palette.tsx`, `live-credits.tsx`, `removable-item.tsx`, `filter-chip.ts`; `src/components/create/shortcuts-dialog.tsx`; `src/components/motion/page-transition.tsx`, `animated-number.tsx`; `src/components/ui/kbd.tsx`; `src/app/(marketing)/template.tsx`, `src/app/(auth)/template.tsx`; `src/lib/commands.ts`, `shortcuts.ts`, `optimistic-removals.ts`, `first-ad.ts` (each with a test), `confetti.ts`; `src/server/search.ts`
  - Changed: `src/app/globals.css`; the `/app` pages; the actions (+ tests) of `ads/[adId]`, `products`, `brand-kit`, `create` and `/app`; `src/server/dashboard.ts`; components in `ads/`, `admin/`, `billing/`, `brand-kit/`, `create/`, `dashboard/`, `images/`, `marketing/`, `presenters/`, `products/`, `templates/`, `ui/`; admin pages; `/design`; `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **New env variables / packages / paid services / database changes:** none.
- **Verified:** format, lint, typecheck, build, 650 app tests (12 new). In a real browser (Chromium) with the built app, the real database and a temporary test user: palette by keyboard and on a phone, page transitions, rename shown before the server answered and undone while offline, a refused ad delete coming back, deletes of an ad / product / brand kit / draft, all wizard shortcuts and the off switch, confetti once and none after a reload, none with reduced motion, credits counting from 600 to 2,000 live, 11 app pages and 4 public pages at 390 px without sideways scrolling, layout shift of 8 pages at most 0.012 (home was 0.106 before its placeholders were corrected). The test user, its workspace and trial claim were deleted; its `audit_log` rows stay, because that table can't be changed by design.
- **Not checked:** confetti and "version ready" with a real AI-made ad (the provider keys aren't set yet: the test changed the ad's status in the database); the hearts in the browser (there are no presenters in the database yet); Safari and Firefox.

### Prompt 40 — 2026-12-19 — Admin panel

- **Request:** Build `/admin` (only for emails listed in `ADMIN_EMAILS`): overview (signups, active workspaces, ads made today / 7d / 30d, revenue from payments, provider cost = sum of `jobs.cost_usd` in ₹ at a configurable rate, gross margin %, failure rate per model); users & workspaces (search, ledger, grant / remove credits with a note, set plan manually, suspend); jobs (failed / stuck filters, input / output, retry, refund); models (enabled, credits, cost, sort order, badges; tier presets editor); reports & moderation log; simple charts; every admin action in `audit_log`. Update the documentation.
- **Found:** `jobs.cost_usd` was empty for fal jobs (fal's result has no price), so the provider cost would have read ₹0. Fixed with a cost estimate saved on every new job (see below). The seed script overwrote every model field, so it would have silently undone admin changes: it now stops and lists the differences.
- **Done:**
  - Migration `20261219190000_admin.sql` (pushed, types regenerated): `profiles.suspended_at` / `suspended_reason`; `jobs.cost_estimate_usd` + trigger `jobs_fill_cost` (a succeeded job without a provider price gets the estimate); `admin_refund_job()` (refund a finished job once, ledger row + audit row with the admin); `admin_daily_stats`, `admin_totals`, `admin_model_stats` (overview numbers, India days); audit-log indexes. SQL tests `supabase/tests/admin.test.sql` (18), added to `npm run db:test`.
  - `ADMIN_EMAILS` (comma list; empty = `ADMIN_EMAIL`), `requireAdmin()` uses it; `config/admin.ts` (₹ rate, stuck minutes, page size, menu, suspend reasons).
  - Jobs save `cost_estimate_usd` (`prepareJob` `units`: the orchestrator and image studio pass seconds / characters / images).
  - Pages `/admin` (overview + `DailyChart`), `/admin/users`, `/admin/jobs`, `/admin/models`, `/admin/reports`, `/admin/audit`, an admin menu on every admin page, `/account-suspended`; suspended people are stopped by `requireOnboardedUser()` and a Supabase ban; the sign-in form explains a ban.
  - Every admin action writes `audit_log` (`logAdminAction`), including bonus credits on `/admin/billing`.
  - `--chart-2` is a slightly darker cyan (the brand cyan failed the chart-colour check on our dark cards); checked with the dataviz palette validator.
- **Files:**
  - New: `config/admin.ts`, `src/lib/admin-stats.ts` (+ test), `src/lib/admin-format.ts`, `src/server/admin-overview.ts`, `admin-users.ts`, `admin-jobs.ts`, `admin-models.ts`, `admin-reports.ts`, `admin-audit.ts`, `admin-panel.test.ts`, `account.test.ts`, `src/app/admin/layout.tsx`, `page.tsx`, `users/`, `jobs/`, `models/`, `reports/`, `audit/` (pages + actions), `admin-actions.test.ts`, `src/app/(marketing)/account-suspended/page.tsx`, `src/components/admin/` (`admin-nav.tsx`, `daily-chart.tsx`, `pager.tsx`, `suspend-controls.tsx`, `job-actions.tsx`, `model-editor.tsx`, `report-actions.tsx`, `audit-list.tsx`, `use-admin-action.ts`), `supabase/migrations/20261219190000_admin.sql`, `supabase/tests/admin.test.sql`
  - Changed: `src/server/admin.ts` (+ test), `account.ts`, `jobs.ts` (+ test), `orchestrator.ts` (+ test), `images.ts`, `src/app/admin/billing/actions.ts` (+ test), `src/app/(auth)/actions.ts`, `src/lib/env.ts`, `src/lib/supabase/types.ts`, `src/app/globals.css`, `config/site.ts`, `scripts/seed-models.ts`, `package.json`, `.env.example`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **New env variables:** `ADMIN_EMAILS` (optional).
- **Verified:** format, lint, typecheck, build, 638 app tests, `npm run db:test` (all 19 files). Every admin query run once against the real database. In the built app every `/admin` page asks for sign-in and `/account-suspended` renders; `npm run db:seed-models` found no differences and wrote as before.
- **Not done yet:** looking at the pages signed in as you (I can't sign in as you here; follow "How to test → Admin panel"); suspending a whole workspace (today: its people); CSV export of the numbers.

### Prompt 39 — 2026-12-19 — Emails: Resend + React Email templates, queue-safe sending, preferences

- **Request:** Using Resend + React Email, create branded dark templates and send: welcome (with 3 free ads), ad ready (thumbnail + link), ad failed (credits refunded), low credits, plan activated, monthly usage summary. Add email preferences in `/app/settings`. Use a queue-safe helper so email failures never break the main flow. Update the documentation.
- **Checked (2026-12-19):** React Email docs — everything (components, `render`, `toPlainText`) now comes from the `react-email` package (6.11.21, MIT); `@react-email/components` is marked deprecated on npm; `render()` is async and takes `{ plainText: true }`. Resend API — `headers`, `reply_to`, an `Idempotency-Key` request header (24 h, max 256 characters), a required `User-Agent`, 10 requests a second per team; List-Unsubscribe + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` (RFC 8058) for emails people can switch off. No new paid service (Resend was already in the stack).
- **Done:**
  - Migration `20261219170000_emails.sql` (pushed, types regenerated): `email_preferences` (RLS: own row), `email_outbox` (server only, unique `dedupe_key`), `claim_email`, `finish_email`, `due_emails`, `email_monthly_usage`. SQL tests `supabase/tests/emails.test.sql` (26), added to `npm run db:test`.
  - Templates in `src/emails/` (layout, parts, theme, 6 emails, registry with zod-checked props, samples); `config/emails.ts`.
  - `src/server/email-queue.ts` (queue-safe outbox sending), `src/server/notifications.ts` (when each email fires), `src/server/email-unsubscribe.ts` (signed links), `src/lib/email-dates.ts`; `sendEmail` gained idempotency key, headers, reply-to, User-Agent.
  - Wired in: onboarding (welcome), `createJob` (low credits after a hold), the render callback + `advanceAd` (ad ready / failed), `recordPlanPayment` (plan activated), `/api/cron/emails` (daily, in `vercel.json`) and `/api/cron/sync-jobs` (sends waiting emails).
  - `/app/settings` Email preferences panel, `/email/unsubscribe` page + `POST /api/email/unsubscribe` (one-click), `/admin/emails` preview + "Send me a test".
- **Files:**
  - New: `config/emails.ts`, `src/emails/` (`theme.ts`, `links.ts`, `layout.tsx`, `parts.tsx`, `welcome.tsx`, `ad-ready.tsx`, `ad-failed.tsx`, `low-credits.tsx`, `plan-activated.tsx`, `monthly-summary.tsx`, `index.tsx`, `samples.ts`, `emails.test.ts`, README), `src/lib/email-dates.ts` (+ test), `src/server/email-queue.ts`, `notifications.ts`, `email-unsubscribe.ts` (each + test), `src/app/(dashboard)/app/settings/actions.ts` (+ test), `src/app/(marketing)/email/unsubscribe/` (page + actions), `src/app/api/email/unsubscribe/route.ts`, `src/app/api/cron/emails/route.ts`, `src/app/admin/emails/` (page + actions), `src/components/settings/` (`email-preferences.tsx`, `unsubscribe-form.tsx`, README), `src/components/admin/send-test-email.tsx`, `supabase/migrations/20261219170000_emails.sql`, `supabase/tests/emails.test.sql`
  - Changed: `src/lib/email.ts`, `src/server/visitor.ts`, `jobs.ts` (+ test), `renders.ts` (+ test), `orchestrator.ts` (+ test), `dashboard.ts`, `billing/records.ts`, `src/app/(auth)/onboarding/actions.ts` (+ test), `src/app/(dashboard)/app/settings/page.tsx`, `src/app/api/cron/sync-jobs/route.ts`, `src/app/api/webhooks/routes.test.ts`, `src/lib/supabase/types.ts`, `vercel.json`, `package.json`, `package-lock.json`, `.env.example`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **New env variables:** none (`RESEND_API_KEY` and `EMAIL_FROM` are now used for these emails too).
- **Verified:** format, lint, typecheck, build, 610 app tests (every template rendered with real React Email), `npm run db:test` (all 18 files). In the built app: the unsubscribe page shows its button for a valid signed link and refuses a bad one, one-click POST with a bad token → 400, `/api/cron/emails` → 401 without the secret and runs against the real database with it, `/admin/emails` and `/app/settings` need sign-in.
- **Not done yet:** a real send (needs your `RESEND_API_KEY`; see "How to test → Emails"); a verified sending domain for `EMAIL_FROM`; Hindi versions of the emails.

### Prompt 38 — 2026-12-19 — Billing without a payment company (manual UPI for now)

- **Request:** Provider-agnostic billing: `PaymentProvider` interface (`createCheckout`, `handleWebhook`, `cancelSubscription`, `getPortalUrl`); a "manual" provider so the admin can mark a plan active and grant credits for beta users paying by UPI; plans from the pricing config; monthly renewals grant the plan's credits with a documented rollover rule (unused paid credits roll over 1 month, trial credits expire after 14 days); top-up packs (500 / 1,500 / 4,000) in INR and USD; `/app/billing` with current plan, balance, filtered usage history, invoices placeholder and upgrade / top-up buttons that say "Payments coming soon — contact us on WhatsApp / email"; a low-credit banner below 200. Update the documentation.
- **Decided:** plan credits last their month + 1; top-ups 12 months; trial 14 days; admin bonuses never; oldest-expiring credits are used first. No admin role existed: the admin is the account signed in with `ADMIN_EMAIL`. Terms, Refund Policy and the pricing FAQ (which said credits don't roll over) now state the rule; legal "last updated" 19 December 2026.
- **Done:**
  - Migrations (pushed, types regenerated): `20261219152428_billing_entry_types.sql` (ledger type `expire`), `20261219152500_billing.sql` (`credit_ledger.expires_at` + checks, trial expiry trigger, `credit_lot_expiries`, `expire_credits`, `expire_due_credits`, `record_plan_payment`, `record_topup_payment`, `cancel_subscription`, `close_ended_subscriptions`; service role only). SQL tests `supabase/tests/billing.test.sql` (43), added to `npm run db:test`.
  - `config/pricing.ts` (`topUpPacks`, `creditValidity`), `config/billing.ts` (provider, threshold, grace days, contact texts, history filters and labels), `siteConfig.whatsappNumber`.
  - `src/server/billing/` (types, records, manual provider, index), `src/lib/billing.ts`, `/api/cron/billing` (daily in `vercel.json`), `/api/webhooks/billing`, shared `src/server/cron-auth.ts` (also used by sync-jobs).
  - `/app/billing` rewritten (+ `actions.ts` `startCheckout`), `CheckoutButton`, `LedgerFilters`, `LowCreditBanner` in the app layout, `useLiveCredits` (the credit pill uses it too).
  - `/admin/billing` + actions, `requireAdmin()`, admin data in `src/server/admin-billing.ts`.
- **Files:**
  - New: `config/billing.ts`, `src/lib/billing.ts` (+ test), `src/lib/use-live-credits.ts`, `src/server/billing/{types,records,manual,index}.ts` (+ `manual.test.ts`), `src/server/admin.ts` (+ test), `src/server/admin-billing.ts`, `src/server/cron-auth.ts`, `src/app/(dashboard)/app/billing/actions.ts` (+ test), `src/app/admin/billing/page.tsx`, `actions.ts` (+ test), `src/app/api/cron/billing/route.ts`, `src/app/api/webhooks/billing/route.ts`, `src/components/billing/` (`checkout-button.tsx`, `ledger-filters.tsx`, `low-credit-banner.tsx`, README), `src/components/admin/` (`billing-admin-forms.tsx`, README), both migrations, `supabase/tests/billing.test.sql`
  - Changed: `config/pricing.ts`, `config/site.ts`, `config/landing.ts`, `config/legal/terms.ts`, `config/legal/refunds.ts`, `config/company.ts`, `src/app/(dashboard)/app/billing/page.tsx`, `src/app/(dashboard)/app/layout.tsx`, `src/app/api/cron/sync-jobs/route.ts`, `src/app/api/webhooks/routes.test.ts`, `src/components/dashboard/credit-pill.tsx`, `src/server/dashboard.ts`, `src/lib/supabase/types.ts`, `vercel.json`, `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **New env variables:** none (`ADMIN_EMAIL` now also names the admin).
- **Verified:** format, lint, typecheck, build, 566 app tests, `npm run db:test` (all 17 files); in the built app `/api/cron/billing` answers 401 without the secret, the billing webhook 404, and `/app/billing` + `/admin/billing` send signed-out visitors to sign-in.
- **Not done yet:** a real payment company (checkout pages, webhooks, automatic renewals, invoice PDFs with GST); the WhatsApp number (`config/site.ts`); the billing page wasn't clicked through signed in here (see "How to test → Billing").

### Prompt 37 — 2026-12-19 — Abuse protection: rate limits, disposable emails, trial limits, Turnstile

- **Request:** Add Upstash rate limits per user and per IP on generate, import, script and upload routes (sensible limits, higher for paid plans). Block disposable email domains at signup. Limit trial: one trial per Google account / email and max 3 trial workspaces per IP per day. Add Cloudflare Turnstile or a simple captcha on email OTP signup (free). Show friendly "slow down" messages. Update the documentation.
- **Checked (2026-12-19):** Upstash Ratelimit docs (`Ratelimit.slidingWindow(tokens, "N s")`, `limit()` → `success` / `reset` in ms, `timeout` lets requests through after it); Supabase CAPTCHA protection supports Cloudflare Turnstile (Authentication → Bot and Abuse Protection), supabase-js `options.captchaToken`, error code `captcha_failed`; Turnstile explicit rendering, tokens single use and 5 minutes, test keys, free plan with unlimited checks. No new paid service (Upstash was already in the stack; Turnstile is free).
- **Done:**
  - Packages `@upstash/ratelimit`, `@upstash/redis`, `disposable-email-domains-js` (CC0, updated weekly from the disposable-email-domains list).
  - `config/limits.ts` (rate limits per plan and IP, sign-in code limits, trials per IP); `src/lib/redis.ts` (client), `src/lib/rate-limit.ts` (messages, memory limiter), `src/server/rate-limit.ts` (`slowDown`, `slowDownFor`, `signInSlowDown`, `limitTier`), `src/server/visitor.ts` (`requestIp`, `keyedHash`, now also used by reports).
  - Limits wired into Generate, retry, more hooks, translations, image set / tools / animate (generate), write scripts / new hook / write hook / translate script (script), import from a link (import), `POST /api/uploads` (429 + `Retry-After`).
  - Sign-in: disposable emails refused, codes limited per IP and email, Turnstile widget (`src/components/auth/turnstile.tsx`) with the token passed to Supabase, friendly `captcha_failed` text.
  - Migration `20261219144837_trial_limits.sql` (pushed, types regenerated): `trial_claims` + new `complete_onboarding()`. Onboarding refuses disposable emails, sends the hashes, and shows "Your workspace is ready" with the reason when the trial is refused. SQL tests `supabase/tests/trial_limits.test.sql` (15), added to `npm run db:test`.
- **Files:**
  - New: `config/limits.ts`, `src/lib/rate-limit.ts` (+ test), `src/lib/email-rules.ts` (+ test), `src/server/rate-limit.ts` (+ test), `src/server/visitor.ts`, `src/components/auth/turnstile.tsx`, `src/app/(auth)/actions.test.ts`, `src/app/(auth)/onboarding/actions.test.ts`, `supabase/migrations/20261219144837_trial_limits.sql`, `supabase/tests/trial_limits.test.sql`
  - Changed: `src/lib/redis.ts`, `src/lib/env.ts`, `src/app/(auth)/actions.ts`, `src/app/(auth)/onboarding/actions.ts`, `src/components/auth/auth-form.tsx`, `src/components/auth/onboarding-wizard.tsx`, `config/onboarding.ts`; actions in `create/` (+ tests), `ads/[adId]/` (+ test), `images/`, `products/` (+ test); `src/app/api/uploads/route.ts` (+ test); `src/server/reports.ts`, `src/app/v/[shareId]/actions.ts`; `src/lib/supabase/types.ts`; `package.json`, `package-lock.json`, `.env.example`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **New env variable:** `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (optional; its secret goes into Supabase). The Upstash keys were already listed; they are now used.
- **Verified:** format, lint, typecheck, build, 527 app tests, `npm run db:test` (all 16 files); `/signup` and `/login` load in the built app.
- **Not done yet:** a live test with real Upstash and Turnstile keys; existing workspaces' trials aren't in `trial_claims` (the hashes need the email, and those people have already onboarded anyway); the contact form still sends nothing.

### Prompt 36 — 2026-12-19 — Safety: moderation everywhere, output checks, AI labels, reports

- **Request:** Wire moderateText into product import, script generation, image prompts and translation; block and explain politely. Output check: NSFW/safety check on generated images and a frame of each video before showing it (a fal model, or a vision LLM via OpenRouter). Custom presenter uploads not allowed ("Coming soon with consent verification"). Every export: AI-generated metadata; optional visible "AI-generated" label toggle in the wizard (on by default for India). "Report this ad" on public share pages → reports table + email to admin. Log all moderation blocks to audit_log. Update the documentation.
- **Checked on fal (2026-12-19):** `fal-ai/x-ailab/nsfw` ($0.001 / image, `image_urls` up to 10 → `has_nsfw_concepts` booleans) — chosen, so no vision LLM was needed; `fal-ai/imageutils/nsfw` ($0.001, one image → a probability) not used; `fal-ai/ffmpeg-api/extract-frame` ($0.0002 / s, `frame_type` first / middle / last). Resend's send-email API (POST /emails, Bearer key, `from` / `to` / `subject` / `html` / `text` → `id`), called with `fetch` (no new package).
- **Done:**
  - Migration `20261219101816_safety.sql` (pushed, types regenerated) + SQL tests `supabase/tests/safety.test.sql` (15), added to `npm run db:test`. Catalog: `x-ailab-nsfw`, `ffmpeg-extract-frame` (credits 0); `npm run db:seed-models` run.
  - `src/server/moderation.ts`: `checkText()` (polite message + audit row), `checkModeration()` is real now (image / video job prompts), `logModerationBlock()`. Pure helpers in `src/lib/moderation.ts` (`blockedMessage`, `safetyTargets`, `OUTPUT_BLOCKED_ERROR`, `LLM_MAX_INPUT_CHARS`).
  - Text checks added to product import / create / save and the script offer / festival; existing checks (Generate, hooks, captions, translations, image notes, creatives) now log and explain.
  - Output check `src/server/output-safety.ts`, run by `completeJob()` (jobs.ts) for studio images and videos and by `POST /api/worker/safety-check` (`checkRenderPoster()` in renders.ts) for each finished ad; the worker (`worker/src/safety.ts`) asks before saving and fails a blocked task for good.
  - MP4 AI comment in `withAiMetadata()`; studio video downloads are tagged.
  - Draft `aiLabel` (`.catch(true)`), wizard switch + India note, review line; render input `visibleAiLabel` (worker draws the label unless it is `false`).
  - "Report this ad": `ReportAdDialog`, `reportAd()` (`src/app/v/[shareId]/actions.ts`), `src/server/reports.ts`, `sendEmail()` implemented (`src/lib/email.ts`), new `config/safety.ts`.
  - `CustomPresenterCard` on `/app/presenters` and in the wizard's presenter step.
  - Shared `isWorkerRequest()` for both worker routes; workspace `country` added to `getAppContext()`.
- **Files:**
  - New: `supabase/migrations/20261219101816_safety.sql`, `supabase/tests/safety.test.sql`, `config/safety.ts`, `src/lib/moderation.ts` (+ test), `src/server/output-safety.ts` (+ test), `src/server/moderation.test.ts`, `src/server/reports.ts` (+ test), `src/server/worker-auth.ts`, `src/app/api/worker/safety-check/route.ts` (+ test), `src/app/v/[shareId]/actions.ts` (+ test), `src/components/ads/report-ad-dialog.tsx`, `src/components/presenters/custom-presenter-card.tsx`, `worker/src/safety.ts` (+ test)
  - Changed: `src/server/moderation.ts`, `jobs.ts` (+ test), `renders.ts` (+ test), `llm.ts`, `images.ts` (+ test), `variations.ts` (+ test), `captions.ts` (+ test), `translations.ts`, `script-request.ts`, `dashboard.ts`, `orchestrator.ts`; `src/lib/ai-metadata.ts` (+ test), `ad-draft.ts`, `generation-inputs.ts` (+ test), `email.ts`, `env.ts`; actions in `create/` (+ tests), `products/` (+ test), `ads/[adId]/` (+ test); `src/app/api/images/[imageId]/download/route.ts`, `src/app/api/worker/callback/route.ts` (+ test), `src/app/v/[shareId]/page.tsx`, `src/app/(dashboard)/app/create/page.tsx`, `presenters/page.tsx`; `src/components/create/` (step-style, step-review, step-presenter, wizard-types); `worker/src/worker.ts`, `queue.ts`, `render/overlays.ts` (+ test); `scripts/seed-models.ts`, `package.json`, `.env.example`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **New env variables:** `ADMIN_EMAIL` (required for report emails), `EMAIL_FROM` (optional).
- **Verified:** format, lint, typecheck (app + worker), build, 501 app tests, 53 worker tests, `npm run db:test` (all 15 files); MP4 tagging on real files (moov first and last, with and without user data): decodes, frames identical, `ffprobe` shows the comment.
- **Not done yet:** a live run of the fal checks and the Resend email (need the keys); an admin page for reviewing reports and blocks (use the SQL above for now); rate limits with Upstash (still a TODO in `src/lib/redis.ts`).

### Prompt 35 — 2026-12-19 — Ad templates (/app/templates)

- **Request:** Build /app/templates: ready-made ad recipes that prefill the wizard (hook style, tone, music, caption style, B-roll prompts, end-card text). Include Diwali sale, Holi offer, Raksha Bandhan gift, Eid special, Christmas sale, wedding season, monsoon sale, Independence Day sale, new launch, limited stock, free delivery, COD available, skincare routine, unboxing, before-after (no medical claims), founder story, agency client pitch. Store in src/config/templates.ts with category, season dates ("Trending now" for upcoming festivals), preview video and copy. Add template cards to the dashboard home. Update the documentation.
- **Done:**
  - `config/templates.ts` rewritten: 17 recipes in 4 categories, each with season (fixed day / approximate lunar dates per year / a window), copy, example hook, note, preview, hook styles, tone, music, caption style, end-card text, festival, offer (COD / free delivery only) and 2 B-roll camera directions. It stays in the root `config/` folder, like all config.
  - `src/lib/templates.ts` (+ test): `indiaToday`, `seasonInfo`, `trendingTemplates`, `homeTemplates`, `templateDraft`.
  - Draft: new `endCardText` (≤30, `.catch("")`). Wizard: prefill from a template, **End-card button text** box in step 5, shown in the review; the festival list comes from the templates.
  - Server: the end-card text goes through the content check with the script; the orchestrator uses the template's B-roll directions (looked up by id on the server); the render input gets an optional `endCardText` that the worker draws instead of the kit's CTA.
  - `/app/templates` (Trending now + All with category filters) and the home section use the new `TemplateCard` / `TemplateGrid`. `FestivalCard` and `upcomingTemplates()` were removed.
  - Dropped templates not in the request: Pongal, Republic Day, Valentine's Day, Summer sale, End-of-season sale, Onam, Navratri, New Year.
- **Files:**
  - New: `src/lib/templates.ts` (+ test), `src/components/templates/` (`template-card.tsx`, `template-grid.tsx`, `README.md`)
  - Changed: `config/templates.ts`, `src/lib/ad-draft.ts`, `src/lib/generation-inputs.ts`, `src/server/orchestrator.ts` (+ test), `src/app/(dashboard)/app/create/page.tsx`, `draft-actions.ts`, `src/app/(dashboard)/app/templates/page.tsx`, `src/components/create/step-script.tsx`, `step-style.tsx`, `step-review.tsx`, `src/components/dashboard/home/home-sections.tsx`, `worker/src/render/overlays.ts` (+ test), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
  - Deleted: `src/components/dashboard/festival-card.tsx`
- **No database change, no new env variables, no new models.**
- **Verified:** format, lint, typecheck (app + worker), build, 464 app tests, 49 worker tests, `npm run db:test` (all 14 files).
- **Not done yet:** real preview videos per template (the placeholder samples are used); a generated ad from a template (needs `FAL_KEY`, R2 and the worker).

### Prompt 34 — 2026-12-19 — Image studio (/app/images)

- **Request:** Build /app/images: product image sets (product → scene presets: studio white, lifestyle home, festive Diwali, outdoor, flat lay, held in hand by an AI model, ad banner with space for text → a set of 4 with Seedream 4.5, 40 credits, product photo as reference); an ad creative maker (headline / offer text and brand colours over a generated image in an in-browser canvas editor: text, logo, badge, CTA button; PNG in 1:1, 4:5, 9:16); tools: background remove and upscale (cheap fal models, check endpoints, add to the models table); "Animate this image" (B-roll or a short product video); a gallery of all images with download and delete. Update the documentation.
- **Checked on fal (2026-12-19):** Seedream 4.5 edit ($0.04 / image, ≤10 reference images, custom sizes 1920–4096 px or 2560×1440–4096×4096 pixels, `num_images` 1–6); Bria RMBG 2.0 ($0.018 / image without a prompt); SeedVR2 upscale ($0.001 / megapixel, factor 1–10, png / jpg / webp); Kling 3.0 Standard image-to-video ($0.084 / s audio off, 3–15 s, start image ≥300 px, shape 0.4–2.5). Not chosen: BiRefNet and rembg (billed by GPU time, no price per image), Recraft Crisp ($0.004 but PNG input only), ESRGAN (per compute second), Clarity ($0.03 / MP).
- **Done:**
  - Migration `20261219065658_image_studio.sql` (pushed, types regenerated): model types `background_removal`, `upscale`, `animation`; one model row per endpoint **and type**; table `studio_images` (RLS: members read / delete, the server writes; Realtime); trigger on `jobs` that fills gallery items when a job ends. SQL tests `supabase/tests/image_studio.test.sql` (17), added to `npm run db:test`.
  - Catalog: `bria-rmbg-2.0` (5), `seedvr2-upscale` (5), `kling-3.0-standard-animate` (75 per 5 s); `creditCosts` + `backgroundRemove`, `upscale`, `productVideo` (also shown on the pricing page's credits table). `npm run db:seed-models` run.
  - Server `src/server/images.ts` (sets, tools, animate, creatives, delete), actions `images/actions.ts`, `addPhotoFromGallery` (products/actions.ts), download route, gallery loaders in `dashboard.ts`.
  - Pages `/app/images` (form + live gallery) and `/app/images/<id>` (creative editor); components in `src/components/images/`.
  - Pure helpers + tests: `config/images.ts`, `src/lib/image-prompts.ts`, `src/lib/studio.ts`, `src/lib/ai-metadata.ts`, `src/lib/creative-canvas.ts`; model inputs in `src/lib/generation-inputs.ts`; upload kind `creative`; `uploadToR2()`; `captionFontFamily`; `creativeHref()`.
- **Files:**
  - New:
    - `supabase/migrations/20261219065658_image_studio.sql`, `supabase/tests/image_studio.test.sql`
    - `config/images.ts`, `src/lib/image-prompts.ts`, `src/lib/studio.ts` (+ test), `src/lib/ai-metadata.ts` (+ test), `src/lib/creative-canvas.ts` (+ test)
    - `src/server/images.ts` (+ test), `src/app/(dashboard)/app/images/actions.ts`, `src/app/(dashboard)/app/images/[imageId]/page.tsx`, `src/app/api/images/[imageId]/download/route.ts`
    - `src/components/images/` (`image-set-form.tsx`, `gallery-card.tsx`, `gallery-live.tsx`, `creative-editor.tsx`, `README.md`)
  - Changed:
    - `src/app/(dashboard)/app/images/page.tsx` (was "coming soon"), `src/app/(dashboard)/app/products/actions.ts`, `src/app/api/uploads/route.ts` (comment)
    - `config/pricing.ts`, `config/app.ts`, `scripts/seed-models.ts`
    - `src/lib/generation-inputs.ts`, `src/lib/uploads.ts`, `src/lib/supabase/types.ts`, `src/server/dashboard.ts`
    - `src/components/dashboard/uploader.tsx`, `src/components/brand-kit/caption-fonts.ts`
    - `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **Env variables:** none new.
- **Verified:** format, lint, typecheck (app + worker), build, 455 app tests, `npm run db:test` (all 14 files).
- **Not done yet:** a real run in the browser (needs `FAL_KEY`, R2 and `OPENROUTER_API_KEY`); the editor's look on a phone was not checked by eye.

### Prompt 33 — 2026-12-19 — Translate this ad

- **Request:** Add "Translate this ad" on a finished variant: choose the target language (Hindi, Hinglish, English, later Tamil / Telugu / Bengali / Marathi) → the LLM translates the script naturally (not word for word, keep the hook punchy) → the user can edit → new TTS → Kling LipSync re-voices the existing presenter clip → the worker re-assembles with new captions. Charge 50 credits. Create it as a new variant linked to the original. Update the documentation.
- **Checked on fal (2026-12-19):** Kling LipSync takes video 2–10 s (720–1920 px, ≤100 MB) and audio 2–60 s (≤5 MB); $0.014 per input-video second rounded up to 5 s; about 12 minutes per request. What happens when the audio and video lengths differ is not documented, so every piece we send has both of exactly the same length.
- **Done:**
  - Migration `20261219043854_ad_translations.sql` (pushed, types regenerated): `render_tasks.kind` (`render` / `lipsync_prep`), the ad-status trigger and `rerender_ad_captions()` only look at `render` tasks, a translation needs its version, one per language. SQL tests `supabase/tests/ad_translations.test.sql` (12), added to `npm run db:test`; the old index name in `ad_generation.test.sql` updated.
  - Translator: `src/server/translations.ts` (`translateAdScript`, `orderTranslation`), actions `translateScript` / `makeTranslation`, dialog `TranslateAd`.
  - Orchestrator: `addTranslation()`, `advanceTranslation()` (voices → cut task → lip-sync pieces → render tasks), Retry for translations; translations left out of the hook plan and the hook-variation limit. Steps and the Lip-sync timeline in `src/lib/ad-plan.ts`, piece rules in `src/lib/lipsync.ts`, `lipsyncInput()` / `LipsyncPrepInput` / render input version 3 (`parts`) in `src/lib/generation-inputs.ts`. The worker callback moves a translation on after its cut.
  - Worker: `lipsync_prep` tasks (`worker/src/lipsync-prep.ts`, `worker/src/render/lipsync.ts`), lip-synced pieces joined before the edit (`joinArgs`), reads render input versions 2 and 3. Checked with real FFmpeg (trim / stretch / loop / pad, exact lengths) and `npm run worker:sample`.
  - Version names everywhere from `src/lib/versions.ts` ("Hook 1 · Hindi"; A/B pack `…_hook1-hindi_9x16.mp4`, share page).
- **Files:**
  - New:
    - `supabase/migrations/20261219043854_ad_translations.sql`, `supabase/tests/ad_translations.test.sql`
    - `src/lib/lipsync.ts`, `src/lib/versions.ts` (each + test), `src/server/translations.ts` (+ test), `src/components/ads/translate-ad.tsx`
    - `worker/src/lipsync-prep.ts`, `worker/src/render/lipsync.ts` (+ test)
  - Changed:
    - `config/scripts.ts`, `config/ad-style.ts`, `config/generation.ts`
    - `src/lib/ad-plan.ts`, `generation-inputs.ts`, `ab-pack.ts`, `use-ad-progress.ts`, `supabase/types.ts` (+ tests)
    - `src/server/orchestrator.ts`, `renders.ts`, `variations.ts`, `ad-files.ts`, `shared-ads.ts`, `dashboard.ts` (+ tests)
    - `src/app/(dashboard)/app/ads/[adId]/page.tsx`, `actions.ts` (+ test), `src/components/ads/ad-status.tsx`
    - `worker/src/worker.ts`, `queue.ts`, `render/render.ts`, `render/filters.ts` (+ test), `sample.ts`, `render/overlays.test.ts`
    - `supabase/tests/ad_generation.test.sql`, `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **Env variables:** none new.
- **Verified:** format, lint, typecheck (app + worker), build, 432 app tests, 48 worker tests, `npm run db:test` (all 13 files), `npm run worker:sample`.
- **Not done yet:** a real translation end to end (needs `FAL_KEY`, R2, `OPENROUTER_API_KEY` and the worker running).

### Prompt 32 — 2026-12-19 — Ad library, ad page player, share links

- **Request:**
  - Build `/app/ads`: a grid of ad projects with thumbnails that play on hover, status badges (rendering / ready / failed), filters (product, language, tier, date), search and sort.
  - Ad detail page: a big player with a 9:16 / 4:5 / 1:1 switcher, the variant list, download buttons, copy share link (a public view-only `/v/[shareId]` page with a "Made with YourBrand" badge), duplicate (wizard prefilled), rename, delete (removes R2 files).
  - Realtime updates while rendering. Update the documentation.
- **Done:**
  - Migration `20261219034330_ad_library.sql` (pushed, types regenerated): `ad_projects.share_id` (format check, unique). SQL tests `supabase/tests/ad_library.test.sql` (6), added to `npm run db:test`.
  - Library: `src/server/ad-library.ts` (filters, search over names + hooks, sort, paging), `src/lib/ad-library.ts` (address ⇄ filters, search pattern, state), `config/ad-library.ts`; components `LibraryCard` (hover / focus preview), `LibraryFilters`, `LibraryLive` (Realtime → refresh).
  - Ad page: `AdPlayer` (versions, formats, downloads) inside the live `AdStatus` (Play on each card), `AdActions` (share / stop sharing, rename, duplicate, delete) → actions in the ad page's `actions.ts` → `src/server/ads.ts`.
  - Downloads: `GET /api/ads/[adId]/download` and the A/B pack now share `src/server/ad-files.ts`.
  - R2: `getObject()` (stream + size), `deletePrefix()`, `mediaBaseOrNull()`; `src/lib/media-url.ts` (addresses in the browser).
  - Public page `src/app/v/[shareId]/page.tsx` + `src/server/shared-ads.ts` + `SharedPlayer`.
- **Files:**
  - New:
    - `supabase/migrations/20261219034330_ad_library.sql`, `supabase/tests/ad_library.test.sql`, `config/ad-library.ts`
    - `src/lib/ad-library.ts` (+ test), `src/lib/media-url.ts` (+ test)
    - `src/server/ad-library.ts`, `ads.ts`, `shared-ads.ts` (each + test), `src/server/ad-files.ts`
    - `src/components/ads/ad-player.tsx`, `ad-actions.tsx`, `library-card.tsx`, `library-filters.tsx`, `library-live.tsx`, `shared-player.tsx`
    - `src/app/api/ads/[adId]/download/route.ts` (+ test), `src/app/v/[shareId]/page.tsx`
  - Changed:
    - `src/app/(dashboard)/app/ads/page.tsx`, `[adId]/page.tsx`, `[adId]/actions.ts` (+ test)
    - `src/components/ads/ad-status.tsx`, `src/lib/use-ad-progress.ts`, `src/lib/ab-pack.ts`, `src/lib/r2.ts`, `src/server/dashboard.ts`
    - `src/app/api/ads/[adId]/ab-pack/route.ts` (+ test), `src/lib/supabase/types.ts`
    - `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **Env variables:** none new.
- **Verified:** format, lint, typecheck, build, 408 app tests, `npm run db:test` (all 12 files). The library query (filters, quoted search, sorts) was run against the real database.
- **Not done yet:** clicking through it in a browser (needs finished ads, so the API keys + worker).

### Prompt 31 — 2026-12-19 — Make more variations + Download A/B pack

- **Request:**
  - On the ad status page, add "Make more variations": pick extra hooks (saved, or newly written), each at the extra-hook price (50 credits), reusing the existing body.
  - Add "Download A/B pack": a ZIP of every variant in every format (`product_hook1_9x16.mp4` …) plus a CSV of hook text per file for Meta Ads Manager.
  - Update the documentation.
- **Done:**
  - Orchestrator `addHookVariations()`: new `ad_variants` (same settings as the main ad); only their hook steps are prepared (extra-hook price each), then `advanceAd`. On failure the held credits are refunded and the new ads removed.
  - `advanceAd` no longer waits for caption-timing steps that were never set up (old ads, a model switched on later).
  - `src/server/variations.ts`: `orderHookVariations` (text rules, repeats, limits, credits) and `writeVariationHook`.
  - `src/server/script-request.ts`: the wizard's request builder, now shared.
  - Page actions `writeHook` / `makeVariations`, dialog `MoreVariations`.
  - `moreVariations` limits (10 versions per ad, 5 per order).
  - `GET /api/ads/[adId]/ab-pack`: streamed ZIP (`src/lib/zip-stream.ts`, new free MIT library **fflate**) + CSV (`src/lib/ab-pack.ts`). `getObjectStream()` in `src/lib/r2.ts`.
  - The page labels the main ad "Main ad (hook 1)" so the cards match the file names.
- **Files:**
  - New:
    - `src/server/variations.ts` (+ test), `src/server/script-request.ts`
    - `src/lib/variations.ts` (+ test), `src/lib/ab-pack.ts` (+ test), `src/lib/zip-stream.ts` (+ test)
    - `src/components/ads/more-variations.tsx`
    - `src/app/api/ads/[adId]/ab-pack/route.ts` (+ test)
  - Changed:
    - `src/server/orchestrator.ts` (+ test), `src/app/(dashboard)/app/ads/[adId]/actions.ts` (+ test) and `page.tsx`, `src/app/(dashboard)/app/create/actions.ts`
    - `src/components/ads/ad-status.tsx`, `src/lib/r2.ts`, `config/ad-style.ts`
    - `package.json` (fflate), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **Env variables:** none new. No migration.
- **Verified:** format, lint, typecheck, build, 384 app tests, `npm run db:test` (all 11). A test ZIP opened cleanly in Python's zipfile (CRC checked).
- **Not done yet:** clicking through it in a browser (needs a finished ad, so the API keys + worker).

### Prompt 30 — 2026-12-18 — Captions: word timings, 5 styles, safe zones, caption editing

- **Request:**
  - Get word timings from a speech-to-text model on fal when TTS has none (check the current endpoint).
  - Draw 5 ASS caption styles in the worker (bold pop, minimal, karaoke, boxed, emoji) with Devanagari fonts bundled.
  - Keep captions out of the Instagram / Reels UI areas.
  - Let users edit caption text per variant and re-render only the assembly (no AI cost).
  - Update the documentation.
- **Checked:**
  - fal (2026-12-18): **Scribe v2** `fal-ai/elevenlabs/speech-to-text/scribe-v2`, $0.008 per audio minute, `words[{text, start, end, type}]`. Chosen over `fal-ai/whisper` (its page shows no usable price) and `fal-ai/wizper` (no word level). Hindi language code not listed: unverified.
  - Meta's Reels safe-zone page: could not be opened (404), so the widely given figures are used.
- **Done:**
  - Migration `20261218175756_captions.sql` (pushed, types regenerated):
    - model type `transcription`, job kind `transcript`;
    - `render_tasks.captions`, `ad_variants.captions` / `caption_rerenders`;
    - `finish_render_task(…, p_captions)`, `rerender_ad_captions()`;
    - SQL tests `supabase/tests/captions.test.sql` (12), added to `npm run db:test`.
  - Model catalog: Scribe v2 (seeded).
  - Ad plan / orchestrator:
    - optional `body:words` / `hook:<id>:words` steps after each voice-over (sent with the voice-over's audio; a failed one doesn't fail the ad);
    - `RenderTaskInput` version 2 (`segments.*.words`, `captions.cues`);
    - `transcriptInput()` / `jobWords()`.
  - Worker:
    - transcript matching (`alignWords`) and the 5 styles (`caption-styles.ts`);
    - bundled fonts (Noto Sans, Noto Sans Devanagari, the 8 brand-kit fonts) and colour emoji pictures (Noto Color Emoji) with the keyword picker;
    - safe zones for captions, logo, labels and the picture-in-picture box;
    - new file names per render, with the old files deleted; caption lines saved with each render;
    - `npm run emoji`; sample `--style=` / `--all-styles`.
  - App:
    - "Edit captions" dialog on a ready ad (`CaptionEditor`) → `editCaptions` action → `editAdCaptions()` (text check, then `rerender_ad_captions`), 5 per ad (`captionEdits` in `config/ad-style.ts`);
    - the worker callback saves the caption lines.
- **Files:**
  - New:
    - `supabase/migrations/20261218175756_captions.sql`, `supabase/tests/captions.test.sql`
    - `src/server/captions.ts` (+ test), `src/lib/captions.ts`, `src/components/ads/caption-editor.tsx`
    - worker: `src/assets.ts`, `src/render/caption-styles.ts`, `emoji.ts`, `fonts.ts`, `safe-zones.ts` (+ tests `caption-styles.test.ts`, `assets.test.ts`), `scripts/make-emoji.ts`, `assets/fonts/**`, `assets/emoji/**`
  - Changed:
    - `src/lib/ad-plan.ts`, `src/lib/generation-inputs.ts`, `src/server/orchestrator.ts`, `src/server/renders.ts`, `src/server/dashboard.ts`, `src/lib/use-ad-progress.ts`, `src/components/ads/ad-status.tsx`
    - `src/app/(dashboard)/app/ads/[adId]/page.tsx`, `src/app/(dashboard)/app/ads/[adId]/actions.ts` (+ tests)
    - `config/ad-style.ts`, `scripts/seed-models.ts`, `src/lib/supabase/types.ts`
    - worker: `src/render/captions.ts`, `overlays.ts`, `filters.ts`, `render.ts`, `src/worker.ts`, `queue.ts`, `storage.ts`, `sample.ts`, `Dockerfile`, `package.json` (opentype.js), `tsconfig.json`, README
    - `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs
- **Env variables:** none new.
- **Verified:**
  - format, lint, typecheck, build;
  - 366 app tests and 43 worker tests (+ worker typecheck);
  - `npm run db:test` (all 11 files, captions 12);
  - all 5 styles and Hindi (boxed, 3 formats) rendered and checked frame by frame.
- **Not done yet:** a real transcript (needs `FAL_KEY`) and a Hindi test of Scribe's `hin` code.

### Prompt 29 — 2026-12-18 — Render worker (/worker) + callback

- **Request:** create the render worker in `/worker` (separate Node.js + TypeScript app, own `package.json`, Dockerfile with FFmpeg): poll `render_tasks` with the service key, claim one atomically, heartbeat; download assets; edit hook + body with B-roll cutaways (picture-in-picture or full screen), music ducked under the voice, corner logo, burned-in captions from word timestamps, end card with CTA and brand colours, trial watermark, AI-generated metadata; output 9:16 / 4:5 / 1:1 H.264 MP4 + poster JPG to R2, mark the task done, call `/api/worker/callback` with `WORKER_SECRET`; clear logs, 2 retries, temp cleanup; explain local Docker + Railway deploy. Update the documentation. (During the work: "Don't use Docker" — nothing was run in Docker; the Dockerfile is only for Railway's own build.)
- **Checked:** Railway docs (2026-12-18): Dockerfile path via `RAILWAY_DOCKERFILE_PATH`, Root Directory empty, "Config as code" files can't be used by new services, `RAILWAY_DEPLOYMENT_DRAINING_SECONDS` (default 0) between SIGTERM and SIGKILL.
- **Done:**
  - Migration `20261218165522_render_worker.sql` (pushed, types regenerated): `render_tasks.heartbeat_at / retry_at / poster_key / duration_seconds`, functions `claim_render_task`, `heartbeat_render_task`, `finish_render_task`, `release_render_task` (service role only). SQL tests `supabase/tests/render_worker.test.sql` (24), added to `npm run db:test`.
  - `/worker`: loop, queue, R2, FFmpeg runner, timeline, captions (estimated word times, ASS), overlays (captions / watermark / AI label / end card via `endCardLook()`), FFmpeg commands, render, sample, esbuild bundle, Dockerfile, `.env.example`, README (local + Railway steps); 19 unit tests. Rendered the sample in all 3 formats on this PC, English and Hindi, and checked the frames and metadata.
  - App: `POST /api/worker/callback` + `src/server/renders.ts` (poster, length, AI label); `watermarkText` in `RenderTaskInput`; Retry resets a render task's attempts; `storageKeys.music()`; root `.dockerignore`; root scripts `worker:test`, `worker:typecheck`, `worker:sample`; the root TypeScript check skips `/worker` (it has its own).
- **Files:** new `supabase/migrations/20261218165522_render_worker.sql`, `supabase/tests/render_worker.test.sql`, `worker/` (package.json, package-lock.json, tsconfig.json, build.mjs, vitest.config.mts, Dockerfile, .env.example, src/**), `.dockerignore`, `src/app/api/worker/callback/route.ts` (+ test), `src/server/renders.ts` (+ test); changed `src/lib/generation-inputs.ts`, `src/lib/uploads.ts`, `src/server/orchestrator.ts` (+ test), `src/lib/supabase/types.ts` (regenerated), `package.json`, `tsconfig.json`, `eslint.config.mjs`, `.prettierignore`, `.gitignore`, `worker/README.md`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** no new app variable (`WORKER_SECRET` already existed; now used by the callback). The worker has its own list (`worker/.env.example`).
- **Verified:** format, lint, typecheck, 352 app tests, 19 worker tests, worker typecheck, `npm run db:test` (all 10 files, render worker 24), build, sample renders (3 formats, English + Hindi), the worker polling the real queue. **Not done yet:** a real ad end to end (needs `FAL_KEY`, R2, `OPENROUTER_API_KEY`), the Railway deploy, music tracks, caption styles + brand fonts (next prompt).

### Prompt 28 — 2026-12-18 — Ad orchestrator + live step timeline

- **Request:** build `src/server/orchestrator.ts` that turns an ad project into finished ads: per ad, TTS for hook + body + CTA, a talking-presenter job (presenter image + audio, model from the tier preset), 2 B-roll clips in parallel (image-to-video from product photos, prompts by the LLM), then a render task for the worker (asset URLs, brand kit, caption style, formats, watermark). Make the body once for hook variations and only the hooks again. Track each step in jobs; a failure refunds only the failed part and marks the ad "needs retry" with a Retry button. `/app/ads/[id]` shows a live step-by-step timeline (voice, presenter, B-roll, assembly) with an estimated time. Update the documentation.
- **Checked on fal (2026-12-18):** presenter models take `image_url` + `audio_url` (Kling AI Avatar v2 Standard / Pro, flashtalk); Kling 3.0 image-to-video takes `start_image_url`, `prompt`, `duration` ("3"–"15"), `generate_audio`, `negative_prompt`. **`fal-ai/flashtalk` (Standard tier) is marked "no longer supported"**, see Good to know.
- **Done:**
  - Migration `20261218161516_ad_generation.sql` (pushed, types regenerated): `jobs.ad_project_id`, `step`, `waiting` (+ one live job per step), `render_tasks.ad_project_id` + one per ad and format, trigger that keeps an ad's status in step with its render tasks. SQL tests `supabase/tests/ad_generation.test.sql` (12), added to `npm run db:test`.
  - `jobs.ts`: `createJob` split into `prepareJob` (row + credits held, waiting) and `submitJob` (sent once, input patch), `failJob`; the cron leaves waiting jobs alone.
  - `src/lib/ad-plan.ts` (steps, credit split, timeline, time left), `src/lib/generation-inputs.ts` (model inputs, job files, `RenderTaskInput`), `config/generation.ts`, `src/server/broll-prompts.ts`, `speechInput()` in `tts.ts`.
  - `orchestrator.ts`: `startAdGeneration` now prepares and starts the jobs, `advanceAd`, `advanceAfterJob`, `advanceActiveAds`, `retryVariant`. The fal webhook advances the job's ad after answering; the cron advances ads still being made.
  - Generate asks for a product photo when B-roll is on. Retry action (`ads/[adId]/actions.ts`). Status page: step timeline per ad, estimate, Needs retry + Retry (`AdStatus`, `useAdProgress` replaces `useAdVariants`). My ads shows "Needs retry" for failed ads.
- **Files:** new `supabase/migrations/20261218161516_ad_generation.sql`, `supabase/tests/ad_generation.test.sql`, `config/generation.ts`, `src/lib/ad-plan.ts` (+ test), `src/lib/generation-inputs.ts` (+ test), `src/lib/use-ad-progress.ts`, `src/server/broll-prompts.ts`, `src/server/orchestrator.test.ts`, `src/app/(dashboard)/app/ads/[adId]/actions.ts` (+ test); changed `src/server/orchestrator.ts`, `src/server/jobs.ts` (+ test), `src/server/tts.ts`, `src/server/drafts.ts`, `src/server/dashboard.ts`, `src/app/(dashboard)/app/create/draft-actions.ts` (+ test), `src/app/(dashboard)/app/ads/[adId]/page.tsx`, `src/app/api/webhooks/fal/route.ts`, `src/app/api/cron/sync-jobs/route.ts`, `src/app/api/webhooks/routes.test.ts`, `src/components/ads/ad-status.tsx`, `src/components/dashboard/ad-card.tsx`, `src/lib/supabase/types.ts` (regenerated), `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs; deleted `src/lib/use-ad-variants.ts`.
- **Env variables:** none new.
- **Verified:** format, lint, typecheck, 347 unit tests (26 new), `npm run db:test` (all 9 files, ad generation 12), build. **Not done yet:** a real run (needs `FAL_KEY`, R2, `OPENROUTER_API_KEY`); the render worker (later prompt); a new Standard presenter model (your decision).

### Prompt 27 — 2026-12-18 — Create-ad wizard (/app/create) + ad status page

- **Request:** build `/app/create` as a step wizard with a progress bar and smooth transitions: 1 product (existing or paste link), 2 script (hooks + body, 1–5 hook variations), 3 presenter (3 recommended by product category), 4 voice & language (English / Hindi / Hinglish, voice, speed), 5 style (tier with badges + example videos, B-roll, 5 caption presets, music mood, brand kit, end card), 6 formats (9:16 default, 4:5, 1:1), 7 review (summary, live price from `estimateCredits`, balance after, Generate; trial → Standard + "watermarked trial" note). Save drafts automatically; on Generate call the orchestrator and open the ad's status page. Update the documentation.
- **Done:**
  - Migration `20261218152108_ad_drafts.sql` (pushed, types regenerated): `ad_projects.settings` + drafts index. SQL tests `supabase/tests/ad_drafts.test.sql` (9), added to `npm run db:test`.
  - `config/ad-style.ts`; `src/lib/ad-draft.ts` (draft shape with defaults, step checks, price order); `src/lib/presenter-recommend.ts` (category + 3 presenters).
  - `src/server/drafts.ts` (draft rows, lookups), `src/server/orchestrator.ts` (`startAdGeneration`: draft → active once, one queued `ad_variants` row per hook), `getCreditPrices()` in `credits.ts`, `listDrafts` / `getAdProject` / `listProjectVariants` in `dashboard.ts`.
  - Actions `saveDraft`, `deleteDraft`, `priceDraft`, `generateAd` (`create/draft-actions.ts`; re-checks ownership, languages, moderation, trial and balance).
  - The wizard (`src/components/create/`), the script editor with 1–5 ticked hooks, selectable presenter cards (+ start filters), a language-locked voice picker, `AddProductDialog` `onAdded`; the old script studio was removed.
  - `/app/ads/[adId]` live status page (`AdStatus`, `useAdVariants` on Realtime); My ads cards link to it (`adHref`); the product page button is now **Create an ad**.
- **Files:** new `supabase/migrations/20261218152108_ad_drafts.sql`, `supabase/tests/ad_drafts.test.sql`, `config/ad-style.ts`, `src/lib/ad-draft.ts` (+ test), `src/lib/presenter-recommend.ts` (+ test), `src/lib/use-ad-variants.ts`, `src/server/drafts.ts`, `src/server/orchestrator.ts`, `src/app/(dashboard)/app/create/draft-actions.ts` (+ test), `src/app/(dashboard)/app/ads/[adId]/page.tsx`, `src/components/create/` (wizard, progress, 7 steps, draft list, types, README), `src/components/ads/` (status + README); changed `src/app/(dashboard)/app/create/page.tsx`, `actions.ts`, `src/app/(dashboard)/app/products/[productId]/page.tsx`, `src/components/scripts/script-editor.tsx` (`script-studio.tsx` deleted), `src/components/presenters/presenter-card.tsx`, `presenter-browser.tsx`, `src/components/voices/voice-picker.tsx`, `src/components/products/add-product-dialog.tsx`, `src/components/dashboard/ad-card.tsx`, `form-parts.tsx`, `config/app.ts`, `config/hooks.ts`, `src/server/credits.ts`, `src/server/dashboard.ts`, `src/lib/validation/script.ts`, `src/lib/supabase/types.ts` (regenerated), `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** none new.
- **Verified:** format, lint, typecheck, 321 unit tests (23 new), `npm run db:test` (all 8 files, ad drafts 9), build (`/app/create` and `/app/ads/[adId]` partial prerender). **Not done yet:** credits and AI jobs on Generate (Prompt 28); a full click-through needs presenters and voices in the database (they need `FAL_KEY` + R2).

### Prompt 26 — 2026-12-18 — Voices: seeder, text-to-speech, voice picker

- **Request:** `scripts/seed-voices.ts`: list the MiniMax Speech voices on fal (check docs), pick good voices for English (Indian accent + US), Hindi and Hinglish, male and female, make a short sample line for each in its language, save samples to R2 and rows to voices (language, gender, style, model, voice_id). `src/server/tts.ts`: `synthesize(text, voice)` → audio URL in R2 + duration + word timestamps if the model returns them. Voice picker: filter by language / gender, play sample, speed slider (0.9–1.15×).
- **Checked (2026-12-18):** fal's MiniMax Speech 2.8 Turbo page + API tab ($0.06 / 1,000 characters; inputs and outputs above; no timestamps) and MiniMax's system voice list (English voices without accent labels; 3 Hindi voices: `hindi_male_1_v2`, `hindi_female_1_v2`, `hindi_female_2_v1`).
- **Done:**
  - Migration `20261218104157_voice_library.sql` (pushed, types regenerated): `voices.model_id` (voice models only), `style`, `language_boost`, `sample_text`, unique per provider + voice id + language. SQL tests `supabase/tests/voices.test.sql` (10), added to `npm run db:test`.
  - `config/voices.ts`, `scripts/voice-catalog.ts` (15 voices), `src/lib/voice-seeding.ts`, `scripts/seed-voices.ts` + `npm run voices:seed` (cost + "yes", dry run, hidden until `--publish`).
  - `src/server/tts.ts` (`synthesize`) and `runFal()` (short fal calls that wait) in `src/lib/providers/fal.ts`.
  - `VoicePicker` (`src/components/voices/`) in the script studio; speaking-time estimates take the speed (`speakingSeconds` / `scriptTiming` have a `speed` argument); `listVoices()`.
  - Moved `ChoiceChips` / `ChoiceCards` to `src/components/dashboard/choice-chips.tsx` and `labelOf()` to `config/labels.ts` (shared).
- **Files:** new `supabase/migrations/20261218104157_voice_library.sql`, `supabase/tests/voices.test.sql`, `config/voices.ts`, `config/labels.ts`, `scripts/seed-voices.ts`, `scripts/voice-catalog.ts`, `src/lib/voice-seeding.ts` (+ test), `src/server/tts.ts` (+ test), `src/components/voices/` (picker + README); changed `src/lib/providers/fal.ts` (+ test), `src/lib/script-timing.ts` (+ test), `src/components/scripts/script-studio.tsx`, `script-editor.tsx`, `src/components/presenters/presenter-card.tsx`, `config/presenters.ts`, `src/app/(dashboard)/app/create/page.tsx`, `src/server/dashboard.ts`, `src/lib/supabase/types.ts` (regenerated), `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** none new (uses `FAL_KEY`, the R2 variables and the Supabase keys).
- **Verified:** format, lint, typecheck, 298 unit tests (13 new), `npm run db:test` voices (10), the seeder's dry run against the real database, build. **Not run for real:** no samples were made yet (`FAL_KEY` + R2 aren't set up).

### Prompt 25 — 2026-12-18 — AI presenter library (generator script + /app/presenters)

- **Request:** `scripts/generate-presenters.ts`: 40 AI presenter portraits with an image model on fal (Seedream or FLUX, check the best current endpoint): Indian and global, ages 20–55, genders, styles (selfie, studio, kitchen, gym, office, outdoor), vertical 9:16, looking at camera, mouth closed, natural light, suitable for talking-avatar models; save to R2 and insert into presenters with tags (gender, age range, ethnicity / region, setting, vibe); invented people only, with a check in the prompt against celebrity likeness. Optional (flag) 4-second idle preview video per presenter with a cheap model, printing the estimated cost and asking for confirmation first. `/app/presenters`: filterable grid (gender, age, region, setting, language), hover to play the preview, favourite presenters.
- **Checked on fal.ai (2026-12-18):** Seedream 4.5 text-to-image $0.04 / image, `portrait_16_9` preset → chosen (FLUX.2 [pro] is priced per megapixel with an unclear 9:16 size; FLUX 1.1 [pro] ultra $0.06). Idle clips: LTX Video 0.9.8 13B distilled $0.02 / s (480p, 9:16, frame count) → chosen; Wan 2.2 A14B $0.04 / s at 480p and Wan 2.2 5B $0.15 / video are both being removed on 2027-01-04; Kling 2.5 Turbo Standard minimum 5 s = $0.21; the LTX-2 fast page doesn't exist.
- **Done:**
  - Migration `20261218091327_presenter_library.sql` (pushed, types regenerated): presenter tags + checks, `generation_prompt` (hidden from users), `presenter_favorites` with RLS. SQL tests `supabase/tests/presenters.test.sql` (18), added to `npm run db:test`.
  - `config/presenters.ts` (tags), `scripts/presenter-roster.ts` (40 people), `src/lib/presenter-generation.ts` (prompts, fal inputs, plan, cost), `scripts/generate-presenters.ts` + `npm run presenters:generate` (cost + "yes" confirmation, dry run, hidden until `--publish`).
  - `/app/presenters`: `PresenterBrowser` (filters, favourites), `PresenterCard` (hover / ▶ preview, AI label, ♥), `src/lib/presenter-filters.ts`, action `setPresenterFavorite`, `listPresenters()` with tags, `listFavoritePresenterIds()`.
  - `src/lib/r2.ts` now imports `./env.ts` (so scripts can use it); shared `nativeSelectClass` in `form-parts.tsx` (also used by the script studio).
- **Files:** new `supabase/migrations/20261218091327_presenter_library.sql`, `supabase/tests/presenters.test.sql`, `config/presenters.ts`, `scripts/generate-presenters.ts`, `scripts/presenter-roster.ts`, `src/lib/presenter-generation.ts` (+ test), `src/lib/presenter-filters.ts` (+ test), `src/app/(dashboard)/app/presenters/actions.ts` (+ test), `src/components/presenters/` (2 components + README); changed `src/app/(dashboard)/app/presenters/page.tsx`, `src/server/dashboard.ts`, `src/lib/r2.ts`, `src/lib/supabase/types.ts` (regenerated), `src/components/dashboard/form-parts.tsx`, `src/components/scripts/script-studio.tsx`, `package.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** none new (uses `FAL_KEY`, the R2 variables and `SUPABASE_SERVICE_ROLE_KEY`).
- **Verified:** format, lint, typecheck, 285 unit tests (19 new), `npm run db:test` presenters (18), the generator's dry run against the real database, build. **Not run for real:** no presenters were generated (it costs money and `FAL_KEY` + R2 aren't set up yet).

### Prompt 24 — 2026-12-18 — Script engine and script studio (/app/create)

- **Request:** script engine `src/server/scripts.ts` and UI. Hook library (problem-solution, unboxing, testimonial-style without fake personal results, 3 reasons, offer & urgency, before / after without medical claims, POV, festival offer), each with a description and example. `generateScripts({ product, brandKit, language: en | hi | hinglish, tone, duration 15 | 20 | 30, hookStyles, count: 5 })` → 5 hooks + one shared body + CTA for spoken delivery; Hindi in Devanagari, Hinglish in Roman script. Estimate speaking time and warn if too long. `moderateText` on the output, regenerate once if flagged. Script editor with hook cards (select / edit / regenerate one), body, CTA, live character count and duration.
- **Done:**
  - `config/hooks.ts` (8 hook styles; in the root `config/` folder, not `src/config/`, like all config), `config/scripts.ts` (languages, speaking speeds, lengths, limits).
  - `src/lib/script-timing.ts`: `countSpokenWords`, `speakingSeconds`, `scriptTiming` (warnings), `wordBudget`.
  - `src/server/scripts.ts`: `generateScripts`, `regenerateHook`, `planHooks`; content rules in every prompt; moderation with one rewrite. `askJson` / `checkLength` exported from `src/server/llm.ts`.
  - `src/lib/validation/script.ts`, server actions `writeScripts` / `writeNewHook` (`src/app/(dashboard)/app/create/actions.ts`).
  - UI: `/app/create` is now the script studio (`ScriptStudio`, `ScriptEditor`, `ChoiceChips` / `ChoiceCards` in `src/components/scripts/`); **Write ad script** button on the product page (`createAdHref()` in `config/app.ts`); the home page's link (`?url=`) now opens **Add product** with the link filled in (`initialUrl` on `AddProductDialog`).
- **Files:** new `config/hooks.ts`, `config/scripts.ts`, `src/lib/script-timing.ts` (+ test), `src/lib/validation/script.ts`, `src/server/scripts.ts` (+ test), `src/app/(dashboard)/app/create/actions.ts` (+ test), `src/components/scripts/` (3 components + README); changed `src/app/(dashboard)/app/create/page.tsx`, `src/app/(dashboard)/app/products/[productId]/page.tsx`, `src/components/products/add-product-dialog.tsx`, `src/server/llm.ts`, `config/app.ts`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** none new (uses `OPENROUTER_API_KEY` / `OPENROUTER_MODEL`).
- **Verified:** format, lint, typecheck, 266 unit tests (22 new), build. Not checked with a real model or in a browser yet: `OPENROUTER_API_KEY` isn't set (steps in "How to test").

### Prompt 23 — 2026-12-18 — Product import (/app/products)

- **Request:** `/app/products` list + "Add product" dialog with "Paste link" and "Upload manually" tabs. Server action `importProduct(url)`: fetch the page safely (only http/https, block private / internal IPs and localhost, 5 s timeout, 3 MB max, max 3 redirects); extract title, description, price, currency, images, brand from JSON-LD Product, OpenGraph and Shopify `/products/<handle>.json`; summarise key benefits (max 5), target customer and pain points with the LLM; copy photos to R2; show an editable product card (title, price, benefits, images reorder / select); handle Shopify, WooCommerce, Amazon / Flipkart where possible and fall back to the manual form gracefully.
- **Checked:** live reads of a real Amazon.in page (title, brand, 21 photos; its main price is empty for automatic readers and the only ₹ prices on the page belong to sponsored products → the Amazon reader now uses the main price block only) and a real Shopify store (blocked at first: this network answers DNS with NAT64 addresses → `isPublicAddress()` now judges those by the IPv4 inside; afterwards the store answered, but too slowly that time → fallback, as designed).
- **Done:**
  - Migration `20261218065422_product_import.sql` (pushed, types regenerated): `products.brand`, `benefits`, `target_customer`, `pain_points`, any 3-letter currency, size checks; `product_images.source_url`; `save_product_images()`. SQL tests `supabase/tests/products.test.sql` (13), added to `npm run db:test`.
  - `src/server/safe-fetch.ts` + `src/lib/network-address.ts` (SSRF-safe fetching with limits), `src/lib/product-extract.ts` (Shopify JSON, JSON-LD, Amazon, OpenGraph, `<title>`), `src/server/product-import.ts` (read page, copy photos), `summariseProduct()` in `src/server/llm.ts`, `sniffImageType()` in `src/lib/uploads.ts`, `publicUrlOrNull()` in `src/lib/r2.ts`.
  - `config/products.ts`, `productHref()` in `config/app.ts`, `src/lib/validation/product.ts`, `src/lib/products.ts` (`formatProductPrice`).
  - Server actions `importProduct`, `createProduct`, `saveProduct`, `addProductPhoto`, `deleteProduct`; `listProducts()` (with main photo) and `getProduct()`.
  - UI: products list with **Add product** dialog, product page `/app/products/[productId]` with the editable card, skeletons; shared `FormSection` / `FieldError` (`form-parts.tsx`, now also used by the brand kit); `<Uploader onRemoved>`.
  - Fix for the first dynamic page under `/app`: the sidebar and phone tab bar now read the address inside `<Suspense>` (the build failed with "URL data in a Client Component outside of Suspense" otherwise).
- **Files:** new `supabase/migrations/20261218065422_product_import.sql`, `supabase/tests/products.test.sql`, `config/products.ts`, `src/server/safe-fetch.ts` (+ test), `src/server/product-import.ts` (+ test), `src/lib/network-address.ts` (+ test), `src/lib/product-extract.ts` (+ test), `src/lib/products.ts`, `src/lib/validation/product.ts` (+ test), `src/app/(dashboard)/app/products/actions.ts` (+ test), `src/app/(dashboard)/app/products/[productId]/page.tsx`, `src/components/products/` (4 components + README), `src/components/dashboard/form-parts.tsx`; changed `src/app/(dashboard)/app/products/page.tsx`, `src/app/(dashboard)/app/brand-kit/page.tsx`, `src/components/brand-kit/brand-kit-editor.tsx`, `src/components/dashboard/app-sidebar.tsx`, `mobile-tab-bar.tsx`, `uploader.tsx`, `skeletons.tsx`, `src/server/llm.ts` (+ test), `src/server/dashboard.ts`, `src/lib/uploads.ts` (+ test), `src/lib/r2.ts`, `src/lib/supabase/types.ts` (regenerated), `config/app.ts`, `package.json` (`db:test`), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** none (uses `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` and the R2 variables you already have).
- **Verified:** format, lint, typecheck, 244 unit tests (95 new), `npm run db:test` (45 + 10 + 25 + 14 + 13), build. Not checked in a browser yet: it needs a signed-in account (steps in "How to test").

### Prompt 22 — 2026-12-18 — Brand kit editor (/app/brand-kit)

- **Request:** build `/app/brand-kit`: upload logo (light & dark versions), brand colours (pickers + palette extracted from the logo automatically), caption font from a curated list, default CTA ("Shop now", "Order on WhatsApp", custom), default end-card style, website / Instagram handle, tone of voice (fun, premium, desi, professional); live preview in a phone mockup with a caption and end card; saves to `brand_kits`; multiple kits for agencies.
- **Checked:** the 8 fonts and their weights / subsets in the installed `next/font/google` (all free Google Fonts, OFL).
- **Done:**
  - Migration `20261218051455_brand_kit_editor.sql` (pushed, types regenerated): new columns `logo_dark_key`, `accent_color`, `cta_text`, `end_card_style`, `instagram_handle`; checks on tone, font id and website; `set_default_brand_kit()` (runs as the user, so RLS still applies). SQL tests `supabase/tests/brand_kits.test.sql` (14), added to `npm run db:test`.
  - `config/brand-kit.ts` (fonts, CTA presets, end-card styles, tones with preview captions, defaults, max 25 kits); `brandKitHref()` in `config/app.ts`.
  - `src/lib/palette.ts` (logo palette + contrast), `src/lib/brand-kit.ts` (`endCardLook`, caption highlight, `displayWebsite`), `src/lib/validation/brand-kit.ts` (shared form rules; cleans up website / Instagram).
  - Server actions: `createBrandKit`, `saveBrandKit`, `saveKitLogo` (replaces `saveBrandLogo`), `removeKitLogo`, `setDefaultBrandKit`, `deleteBrandKit`.
  - UI: kit switcher, `BrandKitEditor`, `BrandKitPreview` (2 phones, container-sized), `BrandKitActions`, `BrandKitSkeleton`; `listBrandKits()` returns the new columns.
- **Files:** new `supabase/migrations/20261218051455_brand_kit_editor.sql`, `supabase/tests/brand_kits.test.sql`, `config/brand-kit.ts`, `src/lib/palette.ts` (+ test), `src/lib/brand-kit.ts` (+ test), `src/lib/validation/brand-kit.ts` (+ test), `src/components/brand-kit/` (`brand-kit-editor.tsx`, `brand-kit-preview.tsx`, `brand-kit-actions.tsx`, `caption-fonts.ts`); changed `src/app/(dashboard)/app/brand-kit/page.tsx`, `actions.ts` (+ test rewritten), `src/server/dashboard.ts`, `src/components/dashboard/skeletons.tsx`, `config/app.ts`, `src/lib/supabase/types.ts` (regenerated), `package.json` (`db:test`), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Env variables:** none.
- **Verified:** format, lint, typecheck, 149 unit tests (35 for the brand kit), `npm run db:test` (45 + 10 + 25 + 14), build. Not checked in a browser yet: it needs a signed-in account (steps in "How to test").

### Prompt 21 — 2026-12-18 — Text helpers: prompt enhancer and text moderation (OpenRouter)

- **Request:** `src/server/llm.ts` with typed OpenRouter helpers (a cheap, fast model, configurable by env): `enhancePrompt(text, kind)` for images / B-roll, and `moderateText(text)` → `{ allowed, reasons }` catching adult, hate, violence, real-person / celebrity names, medical claims, income claims and fake testimonials. JSON output with zod validation and retries; unit tests with mocked responses.
- **Checked (2026-12-18):** openrouter.ai, `google/gemini-2.5-flash-lite`: still listed, no deprecation notice, Google prices $0.05–0.18 input / $0.20–0.72 output per million tokens (usual: $0.10 / $0.40).
- **Done:**
  - `src/server/llm.ts`: `enhancePrompt` (kinds `image` and `broll`, own instructions for each), `moderateText` (7 categories, `allowed` = nothing flagged), both built on the existing `generateJson()` with up to 3 attempts for temporary errors. User text is sent as a quoted JSON string; max 4,000 characters (`LLM_MAX_INPUT_CHARS`).
  - New optional env variable `OPENROUTER_MODEL` (default `google/gemini-2.5-flash-lite`). You asked for the model to come from env, so these helpers don't read it from the `models` table. Keep it the same as the `text` row in `scripts/seed-models.ts` (comment added there).
  - `src/server/llm.test.ts`: 13 tests with a fake `fetch()` (fake timers, so the retry waits don't slow the tests down).
- **Not done (on purpose):** `checkModeration()` (used by `createJob`) still allows everything. Plugging `moderateText` into it is a later step.
- **Files:** new `src/server/llm.ts`, `src/server/llm.test.ts`; changed `src/lib/env.ts`, `.env.example`, `scripts/seed-models.ts` (comment), `src/server/README.md`, `DOCUMENTATION.md`.
- **Env variables:** `OPENROUTER_MODEL` (optional).
- **Verified:** format, lint, typecheck, 120 unit tests (13 new), build.

### Fix — 2026-12-18 — "Blocking Route: Date.now()" error on /onboarding

- **Request:** `/onboarding` showed "Next.js encountered the unstable value `Date.now()` while prerendering".
- **Cause:** with `partialPrefetching` on, Next 16.5 can prerender a page while `cookies()` / `searchParams` already have values. Supabase's `getClaims()` then checks the session's expiry with `Date.now()`, and that clock read happens during the prerender, which Next blocks.
- **Done:** `createSupabaseServerClient()` now calls `await io()` (from `next/cache`) after reading cookies. This keeps everything after it out of the prerender. In server actions, route handlers and real requests it resolves at once. The fix covers every page that reads the session (onboarding, the dashboard, `requireOnboardedUser`).
- **Files:** `src/lib/supabase/server.ts`, `DOCUMENTATION.md`.
- **Verified:** format, lint, typecheck, 107 unit tests, build.

### Fix — 2026-12-18 — The sign-in email's link now signs you in too

- **Request:** sign-in / sign-up emails only had a link, no code, so signing in was impossible.
- **Cause:** the hosted Supabase project still sends its default "Magic link" / "Confirm signup" emails (link only). Supabase may block template changes until custom SMTP is set up. The link pointed to the Site URL (home page), which didn't sign anyone in.
- **Done:** `sendEmailCode(email, next)` now asks Supabase to send the link to `/auth/callback?next=…&via=email`, which swaps it for a session (same as Google) and continues to onboarding or `next`. A failed link (expired, used, other browser) goes to `/login?error=link` with a clear message; the code screen mentions the link. The code still works as before. Docs: SMTP hint in "Sign-in setup", gotcha updated.
- **Files:** `src/app/(auth)/actions.ts`, `src/app/(auth)/auth/callback/route.ts` (+ new `route.test.ts`), `src/components/auth/auth-form.tsx`, `src/components/auth/login-content.tsx`, `DOCUMENTATION.md`.
- **Verified:** 107 unit tests (3 new for the callback), format, lint, typecheck, build. The real email link can only be tested with your inbox (see "How to test" in the answer).

### Prompt 20 — 2026-12-17 — Job system (create, webhooks, cron safety net, live status)

- **Request:** `src/server/jobs.ts` `createJob` (moderation stub, reserve credits, insert, submit with `{APP_URL}/api/webhooks/{provider}?job={id}&token={signed}`, refund at once if submit fails); `/api/webhooks/fal` + `/api/webhooks/prodia` (verify fal signature + our token, copy outputs to R2, commit / refund, idempotent); `/api/cron/sync-jobs` every 5 minutes for jobs stuck over 15 minutes; `useJobStatus(jobId)` with Supabase Realtime; how to expose localhost for webhooks.
- **Checked (2026-12-17):** Vercel cron docs — GET with `Authorization: Bearer <CRON_SECRET>`, production deployments only, UTC, **Hobby = once a day** (a 5-minute schedule fails the deploy; Pro = every minute), no retries. Cloudflare Quick Tunnels — free, no account, `cloudflared tunnel --url http://localhost:3000`, random `trycloudflare.com` address, testing only. fal webhooks and Prodia (no webhooks) as checked in Prompt 18.
- **Done:**
  - Migration `20261217170000_job_system.sql` (pushed): `start_job` (never moves a job backwards), `finish_job` (status + output + cost + commit/refund in one transaction, exactly once; service role only); `jobs` added to Realtime.
  - `src/server/jobs.ts`: `createJob`, `jobWebhookToken` / `verifyJobWebhookToken` / `jobWebhookUrl`, `handleFalWebhook`, `syncJob`, `syncStuckJobs`; outputs copied to `workspaces/{id}/jobs/{jobId}/output-N.ext` (AI-labelled). `src/server/moderation.ts` stub.
  - Routes: `POST /api/webhooks/fal`, `POST /api/webhooks/prodia` (asks Prodia — it has no webhooks), `GET /api/cron/sync-jobs`; `vercel.json` cron.
  - `src/lib/use-job-status.ts`: `useJobStatus(jobId)` → `{ job, isDone, error }`.
  - New env variables `CRON_SECRET` (required) and `WEBHOOK_BASE_URL` (optional, for a tunnel). Your `.env.local`: `CRON_SECRET` and the empty `WEBHOOK_SECRET` were filled with random values.
  - Tests: `supabase/tests/jobs.test.sql` (25 checks, part of `npm run db:test`), `src/server/jobs.test.ts`, `src/app/api/webhooks/routes.test.ts` — 104 unit tests in total.
- **Verified:** SQL tests on PGlite and the real project (45 + 10 + 25); unit tests, format, lint, typecheck, build; live against the real database with a temporary user (deleted afterwards): a stuck job with 200 reserved credits was found by the cron route, failed and refunded, the user's live subscription received the change (without the cost column), webhook routes refused missing / wrong tokens and fake fal signatures, a repeat changed nothing. **Not tested: a real fal / Prodia job — their API keys and R2 aren't set up yet.**
- **Files:** new `supabase/migrations/20261217170000_job_system.sql`, `supabase/tests/jobs.test.sql`, `src/server/jobs.ts` (+ test), `src/server/moderation.ts`, `src/app/api/webhooks/{fal,prodia}/route.ts`, `src/app/api/webhooks/routes.test.ts`, `src/app/api/cron/sync-jobs/route.ts`, `src/lib/use-job-status.ts`, `vercel.json`; changed `src/lib/env.ts`, `src/lib/uploads.ts` (`storageKeys.jobOutput`), `src/lib/supabase/types.ts` (regenerated), `package.json` (`db:test`), `.env.example`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Commands:** none (migration pushed). For local webhooks: see "Webhooks on your computer".
- **Env variables:** `CRON_SECRET` (already added to your `.env.local`; add the same to Vercel later), `WEBHOOK_BASE_URL` (optional, only with a tunnel).

### Prompt 19 — 2026-12-17 — Cloudflare R2 storage, upload API, Uploader component

- **Request:** `src/lib/r2.ts` with the AWS S3 SDK (`uploadBuffer`, `uploadFromUrl`, `getSignedUploadUrl` with size/type limits, `getPublicUrl`, `deleteObject`), folder layout `workspaces/{id}/products`, `/logos`, `/renders/{variantId}/`, `presenters/`, `voices/samples/`; an upload API route with auth and validation; a reusable `<Uploader>` with drag-and-drop, progress and preview; step-by-step R2 bucket, API token and CORS setup.
- **Checked (developers.cloudflare.com/r2, 2026-12-17):** S3 client with region `auto` and the account endpoint; signed links work for GET / HEAD / PUT / DELETE but **not POST forms**; a signed Content-Type must match; CORS JSON format and dashboard path; token and public-URL steps. The docs don't say a signed size is enforced, so the server re-checks every upload. Found by testing: the current AWS SDK adds checksum fields to signed links unless `requestChecksumCalculation: "WHEN_REQUIRED"`.
- **Done:**
  - Installed `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`, `@aws-sdk/lib-storage` (free npm packages).
  - `src/lib/r2.ts` (replaces the stub): the functions above + `getObjectInfo`; AI outputs labelled `ai-generated: true`.
  - `src/lib/uploads.ts`: upload rules (logos 2 MB, product photos 10 MB, JPG/PNG/WebP), folder/key helpers, request schema.
  - `POST /api/uploads`: sign-in (401), workspace membership (403), type/size (400) → signed 5-minute link.
  - `<Uploader>` (`src/components/dashboard/uploader.tsx`): drag-and-drop / tap, preview, progress, saving state, errors with Retry / Remove, screen-reader announcements, optional multiple files.
  - Brand kit page: **Logo** upload (`saveBrandLogo` action: checks the key and the stored file, saves it on the default brand kit, deletes the old logo); brand-kit cards show the logo.
  - Tests: `uploads.test.ts`, `r2.test.ts`, `api/uploads/route.test.ts`, `brand-kit/actions.test.ts` — 30 new, 82 in total.
- **Verified:** format, lint, typecheck, build; in a real browser with a temporary test user (deleted afterwards): SVG and 3 MB files refused with clear messages, the real API answered 401 / 403 / 400 / 503 (no R2 keys yet), drag-and-drop highlight + drop, a simulated full upload (ticket → PUT with the right Content-Type → saving → friendly error because R2 isn't set up), phone layout at 390 px, no console errors. **A real upload into R2 wasn't possible: the 5 `R2_` values in `.env.local` are empty.**
- **Files:** new `src/lib/uploads.ts` (+ test), `src/lib/r2.test.ts`, `src/app/api/uploads/route.ts` (+ test), `src/components/dashboard/uploader.tsx`, `src/app/(dashboard)/app/brand-kit/actions.ts` (+ test); changed `src/lib/r2.ts`, `src/app/(dashboard)/app/brand-kit/page.tsx`, `src/server/dashboard.ts` (`logo_key`), `package.json` (+ lock), `.env.example` (comments), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Commands:** none, until you set up R2 (section 4 → "File storage setup").
- **Env variables:** none new (the 5 `R2_` ones already exist — fill them in).

### Prompt 18 — 2026-12-17 — Provider-agnostic AI layer (fal, Prodia, OpenRouter)

- **Request:** `src/lib/providers`: `types.ts` (`AIProvider` with submit / getStatus / getResult), `fal.ts` (official `@fal-ai/client` queue API with webhooks), `prodia.ts` (current Prodia API), `openrouter.ts` (chat helper with JSON output for scripts), `index.ts` (`getProvider(name)`); `scripts/test-providers.ts` making one cheap real call to each with results and approximate cost.
- **Checked in the docs (2026-12-17):** fal queue + webhook docs (payload `{ request_id, status: OK|ERROR, payload, error }`, ED25519 signature, JWKS URL, retries for ~1 h) and the client's own type definitions (`queue.submit / status / result`); FLUX schnell on fal = $0.003 per megapixel, rounded up. Prodia v2: `POST /v2/job` is synchronous, the async API (beta) is polled, **no webhooks**, `?price=true` returns the price in dollars. OpenRouter: `response_format: json_schema`, `provider.require_parameters`, `usage.cost` returned by default.
- **Done:**
  - Installed `@fal-ai/client` 1.11.0 (free npm package).
  - `types.ts`: `AIProvider`, `JobStatus` (same states as the jobs table), `JobResult` (output, files as links or bytes, cost), `ProviderError` (status + retryable). `getStatus`/`getResult` also take the model id (fal needs it); providers say whether they send webhooks.
  - `fal.ts`: queue submit/status/result, `findFiles()`, `verifyFalWebhook()` / `parseFalWebhook()` (ED25519 with fal's public keys, 5-minute limit).
  - `prodia.ts`: async submit/poll/result (downloads the files, exact price) + `runProdiaJob()` (direct call for quick images).
  - `openrouter.ts`: `generateJson()` with a zod schema → strict JSON, checked, with tokens and USD cost.
  - `index.ts`: `getProvider("fal" | "prodia")`; `http.ts`: shared fetch that turns errors into `ProviderError`s.
  - `scripts/test-providers.ts` + `npm run providers:test` (a missing key only skips that provider).
  - 20 new unit tests (`fal.test.ts`, `prodia.test.ts`, `openrouter.test.ts`) — 52 in total.
- **Verified:** tests, format, lint, typecheck, build. A temporary route importing the providers built fine (then removed). `npm run providers:test` runs and names the missing keys; **the real calls weren't made because the 3 API keys in `.env.local` are empty.**
- **Files:** new `src/lib/providers/{types,http,index}.ts`, `src/lib/providers/{fal,prodia,openrouter}.test.ts`, `scripts/test-providers.ts`; rewritten `src/lib/providers/{fal,prodia,openrouter}.ts` (were stubs); changed `package.json` (+ lock), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Commands:** after adding the keys: `npm run providers:test`.
- **Env variables:** none new (uses the existing `FAL_KEY`, `PRODIA_API_KEY`, `OPENROUTER_API_KEY`).

### Prompt 17 — 2026-12-17 — AI model catalog, ad tier presets, model helpers

- **Request:** `scripts/seed-models.ts` inserting the CLAUDE.md model catalog (avatars, lip-sync, voice, B-roll, images, text) with USD cost per unit and credit price, after checking fal.ai / Prodia docs (report confirmed vs to-check ids); ad tier presets (standard / hd / premium → avatar, voice, B-roll model); `src/server/models.ts` with `getEnabledModels(type)` and `getTierPreset(tier)`.
- **Done:**
  - Checked every id and price on the fal.ai, Prodia and OpenRouter pages: 11 confirmed; Prodia's Wan 2.2 Lightning price and the OpenRouter text price must be checked by hand; FlashTalk is deprecated; Seedance 2.0 Fast is far more expensive than CLAUDE.md assumed (see "AI model catalog").
  - Migration `20261217160000_ad_tier_presets.sql` (pushed): `ad_tier_presets` table (presenter, voice, B-roll model + clip count / length), checks the model types, blocks type changes / deletes of models in use; signed-in users read, only the service role writes.
  - `scripts/seed-models.ts` + `npm run db:seed-models`: 13 models (1 switched off) and 3 presets, safe to re-run (ran twice on the project).
  - `src/server/models.ts`: `getEnabledModels(type)`, `getTierPresets()`, `getTierPreset(tier)` (refuses switched-off models; never returns our costs).
  - `estimateCredits` now prices each tier from its preset's presenter model (`pricesFromCatalog`, replaces `pricesFromModels`), so the price always matches the model that makes the ad.
  - Tests: `supabase/tests/catalog.test.sql` (10 checks; `npm run db:test` now runs both SQL files), `src/server/models.test.ts`, updated credit tests — 32 unit tests.
- **Verified:** SQL tests on PGlite and on the real project (45 + 10); seed run twice → 13 models, 3 presets; the presets query run live returns all three tiers without the cost column; format, lint, typecheck, build pass.
- **Files:** new `scripts/seed-models.ts`, `supabase/migrations/20261217160000_ad_tier_presets.sql`, `supabase/tests/catalog.test.sql`, `src/server/models.ts`, `src/server/models.test.ts`; changed `src/lib/credit-estimate.ts` (+ test), `src/server/credits.ts` (+ test), `src/lib/supabase/types.ts` (regenerated), `package.json` (`db:seed-models`, `db:test`), `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Follow-up (your decision):** Standard and HD B-roll switched from Seedance 2.0 Fast to Kling 3.0 Standard (2 × 5 s ≈ ₹74 instead of ₹213) and re-seeded; CLAUDE.md §4 updated.
- **Commands:** none for you (already pushed and seeded). On a new database: `npm run db:push`, `npm run db:types`, `npm run db:seed-models`.
- **Env variables:** none.

### Prompt 16 — 2026-12-17 — Credit system (Postgres functions, TypeScript wrappers, price estimate, tests)

- **Request:** Credit functions as SECURITY DEFINER Postgres functions callable only by the service role: `get_balance`, `reserve_credits` (clear error when too low), `commit_credits`, `refund_credits` (idempotent), `grant_credits`; trial credits only for Standard and watermarked, with `has_trial_only`. `src/server/credits.ts` with typed wrappers and `estimateCredits(adConfig)` priced from the models table. Vitest unit tests + an SQL test script. A simple explanation.
- **Done:**
  - Migration `20261217150000_credit_functions.sql` (pushed): the 6 functions (workspace lock against double spending, error codes + readable details, idempotent reserve / commit / refund / top-up per payment, admin grants need a reason and are audited, trial rule enforced inside `reserve_credits` which also watermarks the ad); execute only for `service_role`. Added `models.credits_per_hook` and seeded 4 models (FlashTalk, Kling Avatar v2 Standard / Pro, Kling LipSync) with prices checked on fal.ai today and credits from `config/pricing.ts`.
  - `src/server/credits.ts`: `getBalance`, `hasTrialOnly`, `reserveCredits`, `commitCredits`, `refundCredits`, `grantCredits`, `estimateCredits`, `CreditError` (typed codes). `src/lib/credit-estimate.ts`: order schema (zod), `pricesFromModels`, `calculateCredits`.
  - Tests: Vitest installed (`npm test`, 26 tests: pricing maths, limits, invalid orders, prices from models, matches `config/pricing.ts`, DB price changes, error mapping). `supabase/tests/credits.test.sql` (`npm run db:test`, 45 checks, rolls back).
  - Upgraded `@types/node` 20 → 22 (your Node.js is 22; Vitest 5 requires it).
- **Verified:** SQL tests pass on PGlite and on the real project (45/45; nothing left behind afterwards); a deliberately wrong expectation is caught; via the API, errors arrive as code + sentence and the public key gets "permission denied"; 26/26 unit tests; format, lint, typecheck, build pass.
- **Found while checking fal (please decide):** `fal-ai/flashtalk` is deprecated on fal; Kling LipSync is $0.014 per input second (not per 5 s) and takes 2–10 s clips. See "Good to know". CLAUDE.md §5 updated with both notes.
- **Files:** new `supabase/migrations/20261217150000_credit_functions.sql`, `supabase/tests/credits.test.sql`, `src/server/credits.ts`, `src/server/credits.test.ts`, `src/lib/credit-estimate.ts`, `src/lib/credit-estimate.test.ts`, `vitest.config.mts`; changed `src/lib/supabase/types.ts` (regenerated), `package.json` (`test`, `db:test`, Vitest, @types/node), `package-lock.json`, `CLAUDE.md`, `DOCUMENTATION.md`, READMEs.
- **Commands:** `npm install` (on another computer). The migration is already pushed.
- **Env variables:** none.

### Prompt 15 — 2026-12-17 — App shell for /app (sidebar, top bar, live credits, home, section pages)

- **Request:** Collapsible sidebar (9 sections, Create ad highlighted) + phone bottom tab bar (4 + More); top bar with workspace switcher, live credit balance, Buy credits, notifications, user menu; `/app` home with greeting, onboarding checklist, paste-link box, recent ads, credits usage mini chart, festival template suggestions; empty states and loading skeletons everywhere.
- **Done:**
  - App frame (`app/layout.tsx`): sidebar (remembers collapsed), sticky top bar, bottom tab bar on phones with a "More" sheet, skip-to-content link; `/app` is `noindex`.
  - Top bar: workspace switcher (server action `switchWorkspace` — RLS only allows your own workspaces), live credit pill (Supabase Realtime on `credit_ledger`, animated number), Buy credits, bell with empty state, user menu.
  - New migration `20261217140000_realtime_credits.sql` (pushed): sends new `credit_ledger` rows to the browser.
  - Home: time-based greeting, 3-step checklist from real data, paste-link box → Create ad, recent ads grid, 14-day credits-used bar chart (tooltips + screen-reader table), upcoming festival templates (`config/templates.ts`, 15 templates with month windows; lunar-calendar festivals say "date varies").
  - 9 section pages with real queries, empty states and skeletons: Create ad (reads `?url=` / `?template=`), My ads, Products, Presenters, Brand kit, Image studio, Templates, Billing & credits (balance, plan, plans "Coming soon", credit history), Settings.
  - Shared pieces: `EmptyState`, `PageHeader` / `PageContainer`, skeletons, `AdCard`, `FestivalCard`; `Logo` got `href` / `iconOnly`. Removed `AccountBar` and `getWorkspaceSummary` (replaced by the top bar and `getAppContext`).
- **Verified on the real project** (temporary test user + 2nd workspace + 1 product made with the admin API, then deleted): all 9 links and titles, Create ad highlighted, checklist "1 of 3" (product ticked), `?url` / `?plan` carried to the home page, paste box → `/app/create?url=…`, collapse remembered after navigation, every section page renders, workspace switch (credits 0 ↔ back) and back, bell and user menu, **credit pill updated live 0.5–1.5 s after a ledger insert**, phone layout at 390 px and 320 px (no sideways scroll, tab bar + More sheet), no console errors. Found and fixed during testing: Realtime joined without the user's token (now `setAuth()` first) and the top bar was 23 px too wide on phones.
- **Files:** new `config/app.ts`, `config/templates.ts`, `supabase/migrations/20261217140000_realtime_credits.sql`, `src/server/dashboard.ts`, `src/app/(dashboard)/app/actions.ts`, 9 pages under `src/app/(dashboard)/app/*/page.tsx`, `src/components/dashboard/` (app-sidebar, mobile-tab-bar, nav-icons, app-top-bar, workspace-switcher, credit-pill, notifications-menu, user-menu, empty-state, page-header, skeletons, ad-card, festival-card, `home/*`); changed `src/app/(dashboard)/app/layout.tsx`, `page.tsx`, `src/components/dashboard/app-home.tsx`, `src/server/account.ts`, `src/components/marketing/logo.tsx`, READMEs, `CLAUDE.md`, `DOCUMENTATION.md`; deleted `src/components/dashboard/account-bar.tsx`.
- **Commands:** none for you (the migration is already pushed). On another computer: `npm run db:push`.
- **Env variables:** none.

### Prompt 14 follow-up — 2026-12-17 — Connected to Supabase, migrations pushed, full flow tested

- **Request:** Supabase keys added to `.env.local` — connect, finish what was left, don't use Docker.
- **Done:**
  - CLI logged in to the right account and linked to the project; all 6 migrations pushed (`npm run db:push`); real types generated (`npm run db:types`) replacing the stand-in.
  - Found that the project sends **8-digit** codes: the code length is now one setting (`otpLength` in `config/onboarding.ts`, used by the form and the check) and the setup guide says to set Supabase's "Email OTP length" to 6.
- **Verified on the real project** (temporary test user made with the admin API — no email sent — then deleted): code sign-in → signed-in `/signup?url=…&plan=growth` → onboarding with the name pre-filled from the account → field errors on empty / unticked steps → "$ USD" for the United States → `/app?url=…&plan=growth` showing 600 credits, the product link and the Growth note. Database: profile (role, onboarded), workspace (slug, country, currency, category), owner membership, one `trial` ledger row of 600, 2 declarations with IP + browser, audit entry, balance view 600. Signed-in `/login` and `/onboarding` → `/app`; Sign out → home, then `/app` → login. No console errors. (One empty audit entry from the test remains — the audit log is append-only by design.)
- **Files:** `src/lib/supabase/types.ts` (generated), `config/onboarding.ts`, `src/lib/validation/auth.ts`, `src/components/auth/auth-form.tsx`, `DOCUMENTATION.md`. Also created locally (not in Git): `supabase/.temp/` (link info).
- **Commands / env variables:** none.

### Prompt 14 — 2026-12-17 — Sign-in (Google + email code), protected pages, onboarding

- **Request:** Supabase Auth with Google and email OTP (6-digit code); dark split `/login` and `/signup` (form left, looping sample ads right); protect `/app/*` and `/admin/*`; 3-step onboarding with progress (name / brand / role → country + category → AI-content declaration and Acceptable Use Policy, stored in `declarations`); on completion create the workspace (user = owner), give 600 trial credits via the ledger and go to `/app`, keeping `?url=` / `?plan=`; exact Google setup steps.
- **Done:**
  - Supabase clients implemented (`@supabase/ssr` 0.12.7 + `@supabase/supabase-js` 2.120.1, free): browser, server (session cookies) and admin (secret key).
  - `src/proxy.ts` (Next 16's middleware): refreshes the session, protects `/app`, `/admin`, `/onboarding`, sends signed-in users away from `/login` / `/signup`. Safe `?next=` handling (`src/lib/redirects.ts`).
  - `/login`, `/signup` (split layout in `src/app/(auth)/layout.tsx`), `AuthForm` (Google button + email → code, resend timer, auto-submit), `/auth/callback` route for Google, server actions in `src/app/(auth)/actions.ts` with friendly error messages; the Google button explains when Google isn't enabled yet.
  - `/onboarding`: `OnboardingWizard` (3 animated steps, progress bar, per-step checks with zod, accessible errors and focus), server action calling the new database function `complete_onboarding` (migration `20261217130000_onboarding.sql`: `profiles.job_role` + `onboarded_at`, `workspaces.category`; users can no longer write `onboarded_at` / `email` on their profile).
  - `/app`: header with workspace, credits and sign out; welcome page with balance and the carried-over product link / plan.
  - Sign-in code email template `supabase/templates/sign-in-code.html` (also wired into `supabase/config.toml` for local use); `config/onboarding.ts` for all texts and choices; `normalizeProductUrl` moved to `src/lib/product-url.ts`; `isPlanId()` in `config/pricing.ts`; `/signup` added to the sitemap; `/app`, `/onboarding`, `/auth/` blocked in robots.txt.
- **Verified so far:** database function tested on Postgres (PGlite) — 81 checks incl. idempotent double submit, owner + 600 credits + 2 declarations, users can't call it or mark themselves onboarded. format, lint, typecheck, build pass. Against the real Supabase project: signed-out redirects for `/app`, `/onboarding`, `/admin`; `/auth/callback` without a valid code → `/login?error=google`; `?next=//evil.com` ignored; `/signup?url&plan` shows both and passes them on; Google button shows "isn't switched on yet"; desktop and phone screenshots checked. **Not yet tested:** the full code → onboarding → `/app` flow, because the migrations aren't pushed yet (the CLI is logged in to a different Supabase account than the project in `.env.local`).
- **Note:** `src/lib/supabase/types.ts` is currently a stand-in generated from the migrations; `npm run db:types` replaces it with Supabase's own version after the push.
- **Files:** new — `src/proxy.ts`, `src/app/(auth)/{layout.tsx,actions.ts}`, `src/app/(auth)/{login,signup,onboarding}/page.tsx`, `src/app/(auth)/onboarding/actions.ts`, `src/app/(auth)/auth/callback/route.ts`, `src/app/(dashboard)/app/{layout,page}.tsx`, `src/components/auth/*` (auth-form, auth-form-skeleton, auth-heading, google-icon, login-content, signup-content, onboarding-content, onboarding-wizard, README), `src/components/dashboard/{account-bar,app-home}.tsx`, `src/server/account.ts`, `src/lib/{redirects,product-url}.ts`, `src/lib/validation/{auth,onboarding}.ts`, `src/lib/supabase/types.ts`, `config/onboarding.ts`, `supabase/migrations/20261217130000_onboarding.sql`, `supabase/templates/sign-in-code.html`; changed — `src/lib/supabase/{client,server,admin}.ts`, `src/components/marketing/hero-form.tsx`, `config/{site,pricing}.ts`, `src/app/{robots,sitemap}.ts`, `supabase/config.toml`, `supabase/migrations/README.md`, `package.json`, `package-lock.json`, READMEs, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands:** `npm install`; then `npx supabase login` (with the account that owns the project), link, `npm run db:push`, `npm run db:types` (section 4).
- **Env variables:** none new (`NEXT_PUBLIC_APP_URL` must be `http://localhost:3000` locally — it's the base of the Google return address).

### Prompt 13 — 2026-12-17 — Supabase database (tables, RLS, credit ledger)

- **Request:** create Supabase SQL migrations for profiles, workspaces, members, brand kits, products, images, presenters, voices, models, ad projects/variants, jobs, render tasks, credit ledger, plans, subscriptions, payments, declarations, reports and audit log; RLS on every table (workspace members only; presenters/voices/models readable by signed-in users; only the service role writes models, credit_ledger and jobs); a `workspace_credit_balance` view; step-by-step CLI instructions and type generation.
- **Done:**
  - 5 migration files (20 tables, 1 view, enums, indexes, foreign keys, `updated_at` triggers). New users get a profile automatically; a new workspace makes its creator the owner.
  - RLS on every table with helper functions `is_workspace_member()` / `has_workspace_role()`; column-level grants hide our costs and stop users from changing ad status, outputs or AI labels; ledger, declarations and audit log are append-only.
  - Credit ledger with safety rules (one refund/commit per job, one trial per workspace, correct signs) and the balance view (`security_invoker`, so RLS applies).
  - Supabase CLI added as a dev dependency (2.122.1; v3 exists but is a major upgrade — not done); `supabase/config.toml` created; npm scripts `db:push` and `db:types`; generated `types.ts` excluded from Prettier and ESLint.
- **Verified:** all migrations applied on Postgres (PGlite, a WebAssembly build of Postgres, with a small stand-in for Supabase's `auth` schema and roles) and 71 checks passed: users only see their own workspaces, can't join or write other workspaces, can't read costs, write credits/jobs/models, fake IPs, or edit the ledger; owner/admin rules; cross-workspace links blocked; balance math (trial → reserve → refund); duplicate refund/trial rejected; workspace/user deletion cascades correctly; RLS on every table. Not yet run against a real Supabase project (none connected yet) — `npm run db:types` needs that.
- **Files:** `supabase/migrations/20261217120000_accounts.sql`, `…120100_brand_and_catalog.sql`, `…120200_models_ads_jobs.sql`, `…120300_credits_and_billing.sql`, `…120400_compliance.sql`, `supabase/migrations/README.md`, `supabase/config.toml` (new), `package.json`, `package-lock.json`, `.prettierignore`, `eslint.config.mjs`, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands:** `npm install` (adds the Supabase CLI), then the "Database setup" steps in section 4.
- **Env variables:** none new (uses the existing Supabase keys).

### Fix — 2026-12-17 — "URL data outside of Suspense" (instant navigation)

- **Request:** dev overlay showed `Route "/use-cases/[slug]": Next.js encountered URL data during prerendering or a navigation` — explain and fix.
- **Cause:** the page awaited `params` at the top, so Next.js 16.3+ couldn't make one shared, prefetchable page frame for all `/use-cases/...` links (the "instant navigation" check). The blog post page had the same pattern.
- **Done:** followed the official fix (`node_modules/next/dist/docs/messages/instant-shell-url-data.md`): the slug is now read inside `<Suspense>` by `UseCaseContent` / `BlogPostContent`, with layout-matching skeletons (`UseCaseSkeleton`, `BlogPostSkeleton`). The blog's "All posts" link and sign-up box stay in the instant frame. Added `postHref()` in `config/blog.ts` (one place for post URLs).
- **Verified:** format, lint, typecheck, build (all pages still prerendered). In `next dev`, client-side navigation /use-cases → a use case and /blog → a post shows no insight in the dev overlay and no console errors. Prerendered HTML still contains the full text, FAQ and JSON-LD; browsers and link-preview bots (Facebook, LinkedIn, WhatsApp user agents) get the title, share image tags and content.
- **Files:** `src/app/(marketing)/use-cases/[slug]/page.tsx`, `src/app/(marketing)/blog/[slug]/page.tsx`, `src/app/(marketing)/blog/page.tsx`, `src/app/sitemap.ts`, `config/blog.ts`, `src/components/marketing/{use-case-content,use-case-skeleton,blog-post-content,blog-post-skeleton}.tsx` (new), `src/components/marketing/README.md`, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands / env variables:** none.

### Prompt 12 — 2026-12-17 — SEO, use-case landing pages and MDX blog

- **Request:** Metadata for every marketing page, OpenGraph/Twitter images with next/og (dark branded design), sitemap.xml, robots.txt, JSON-LD (Organization, SoftwareApplication, FAQPage on pricing); dynamic SEO pages `/use-cases/[slug]` from a config file (ai-ugc-video-ads, ai-product-video-maker, hindi-video-ads, skincare-video-ads, fashion-reels-ads, diwali-sale-video-ads, ugc-ads-for-agencies), each with headline, intro, benefits, sample videos, FAQ and CTA; a simple MDX blog with 2 starter posts.
- **Done:**
  - Read the Next.js 16 docs (MDX, opengraph-image, sitemap, robots, JSON-LD, dynamic routes with Cache Components).
  - `src/lib/seo.ts`: `pageMetadata()` (title, description, canonical, OpenGraph, Twitter, default share image) used by every marketing page, plus JSON-LD builders; `src/components/seo/json-ld.tsx` (escapes `<`). Root layout got OpenGraph/Twitter defaults.
  - Share images: `src/lib/og-image.tsx` (logo, eyebrow, headline, subtitle, language pills, domain, gradient glows) with bundled Space Grotesk / Inter fonts; default `opengraph-image` + `twitter-image`, and per-page ones for use cases and blog posts. Brand icon (`icon.tsx`, `apple-icon.tsx`, shared `brand-mark.tsx`) replaces the default Next.js favicon.
  - `sitemap.ts`, `robots.ts`.
  - JSON-LD: Organization + SoftwareApplication (7 offers from `config/pricing.ts`) on the home page, FAQPage on `/pricing` and use-case pages, BlogPosting on posts.
  - Use cases: slugs + labels in `config/site.ts` (`useCasePages`, also feeds the footer), content in `config/use-cases.ts` (typed: every slug must have content; numbers from `config/pricing.ts`), `/use-cases` index and `/use-cases/[slug]` (prebuilt with `generateStaticParams`).
  - Blog: `@next/mdx` (+ `@mdx-js/loader`, `@mdx-js/react`, `@types/mdx`), `next.config.ts` page extensions, `src/mdx-components.tsx`, `config/blog.ts`, posts "What are AI UGC ads?" and "5 hooks that work for Indian D2C ads", `/blog` and `/blog/[slug]`.
  - Reuse: new `FaqAccordion` (replaces `PricingFaq`), `freeTrialLine` in `config/pricing.ts`, `ShowcaseGallery` got `maxColumns` (3 for short lists).
  - Verified: format, lint, typecheck, build (51 pages, all use cases / posts / share images prebuilt). robots.txt and sitemap.xml (22 URLs) correct; every page has title, description, canonical, og/twitter tags and image; per-page share images render at 1200×630; JSON-LD parses (Organization, SoftwareApplication with 7 offers, FAQPage 6 / 4 questions, BlogPosting). Browser: all 7 use-case pages + index + blog pages at 1280 px and 390 px, sample players, FAQ, internal links, footer links; no sideways scroll, no console errors.
  - Fixed along the way: default share image missing on pages with their own metadata; per-page images overridden by the default (`ownImage`); empty 4th gallery column on pages with 3 samples; quote marks in headings; OneDrive `.next` EPERM again.
- **Files:** `config/use-cases.ts`, `config/blog.ts`, `src/content/blog/*.mdx`, `src/mdx-components.tsx`, `src/lib/{seo.ts,og-image.tsx,brand-mark.tsx}`, `src/components/seo/json-ld.tsx`, `src/components/marketing/faq-accordion.tsx`, `src/assets/fonts/*`, `src/app/{sitemap.ts,robots.ts,opengraph-image.tsx,twitter-image.tsx,icon.tsx,apple-icon.tsx}`, `src/app/(marketing)/use-cases/**`, `src/app/(marketing)/blog/**` (all new); `config/site.ts`, `config/pricing.ts`, `next.config.ts`, `package.json`, `src/app/layout.tsx`, every marketing `page.tsx` (metadata), `src/components/marketing/showcase-gallery.tsx`, `.env.example`, READMEs, `CLAUDE.md`, `DOCUMENTATION.md`. Removed: `src/app/favicon.ico`, `src/components/marketing/pricing-faq.tsx`.
- **Commands:** `npm install` (adds the MDX packages from `package.json`).
- **New env variables:** none (but `NEXT_PUBLIC_APP_URL` must be the real domain in production).

### Prompt 11 — 2026-12-17 — About, Contact and legal pages

- **Request:** `/about`, `/contact` (form that later sends email; for now validates with zod and shows success) and legal pages `/terms`, `/privacy`, `/refunds`, `/acceptable-use`, `/ai-content-policy`, `/grievance` with template text for an Indian AI SaaS selling to businesses: AI-content labelling (IT Rules 2026), no real-person likeness without consent, banned content (adult, hate, misleading health/income claims, deepfakes), credit refund rules (auto refund on failed generations), grievance officer placeholder. A "Template — have a lawyer review before launch." code comment at the top of each legal page, clean readable prose layout.
- **Done:**
  - Checked the 2026 IT Rules amendment (notified 10 Feb 2026, in force 20 Feb 2026: AI-content labels, metadata / unique identifier, user declarations, faster takedowns) and the DPDP Rules 2025 (grievance answers within 90 days, Data Protection Board) before writing.
  - `config/company.ts`: company details with `[placeholders]`, grievance officer, last-updated date, About and Contact words.
  - `config/legal/` (`types.ts` + one file per policy): structured text (sections of paragraphs and bullet lists). Numbers like billing period and trial credits come from `config/pricing.ts`.
  - `src/components/legal/legal-page.tsx`: shared reading layout (68-character line length, sticky / foldable table of contents, summary box, auto-linked emails, related policies).
  - 6 legal routes, each with the lawyer-review comment; `/grievance` adds a contact card.
  - `/contact`: `ContactForm` (client) with zod rules in `src/lib/validation/contact.ts` (reusable by the future email Server Action), per-field errors, focus on the first error, live re-check after the first submit, accessible success message.
  - `/about` page.
  - `config/site.ts`: named links for about, contact and every legal page; footer now points to the new top-level URLs.
  - Verified: format, lint, typecheck, build (all 8 pages static). All 8 pages return 200, titles and h1s correct, footer links point to the new URLs, table-of-contents jump lands below the navbar, no sideways scroll at 1280 px or 390 px, no console errors. Contact form: empty submit → 4 errors + focus on name; bad email stays flagged; valid → thank-you with focus; "Send another message" resets.
  - Fixed: an outline button on /about had an invisible border (used `buttonVariants` without `cn()`); switched to the site's usual `<Button render={<Link/>}>` pattern.
- **Files:** `config/company.ts` (new), `config/legal/{types,terms,privacy,refunds,acceptable-use,ai-content-policy,grievance}.ts` (new), `config/site.ts`, `src/components/legal/legal-page.tsx` (new), `src/components/marketing/contact-form.tsx` (new), `src/lib/validation/contact.ts` (new), `src/app/(marketing)/{about,contact,terms,privacy,refunds,acceptable-use,ai-content-policy,grievance}/page.tsx` (new), READMEs, `DOCUMENTATION.md`.
- **Commands:** none.
- **New env variables:** none.

### Prompt 10 — 2026-12-17 — Pricing page + home pricing section

- **Request:** `/pricing` and a home pricing section: ₹ INR / $ USD toggle (default from Vercel's `x-vercel-ip-country`, INR for India or unknown, else USD); Starter / Growth / Agency cards with credits and "about X standard ads", Growth "Most popular", monthly only with a disabled "Yearly — coming soon"; "What credits buy" table; free-trial callout (3 free standard ads, no card needed); calculator (ads per month slider + tier → recommended plan); FAQ accordion (rollover, watermark, languages, cancel, commercial use, refunds); all plan data in one config file used later by billing; buttons → `/signup?plan=…`.
- **Done:**
  - `config/pricing.ts` (root `config/` folder, like the other config files): `plans`, `creditCosts`, `adTiers`, `planFeatures`, `billing`, `freeTrial` + helpers `getPlan`, `adsFor`, `pricePerStandardAd`, `recommendPlan`, `signupHrefForPlan`.
  - `src/lib/visitor-currency.ts` (server-only) reads `x-vercel-ip-country` via `headers()` and uses the existing `currencyForCountry()`; `VisitorCurrency` wraps the price area in `<Suspense>` (Cache Components rule) with a `PricingSkeleton` fallback, so `/` and `/pricing` stay mostly prerendered (◐ Partial Prerender).
  - `CurrencyProvider` / `CurrencyToggle` share the chosen currency between the cards and the calculator.
  - Components: `pricing-plans.tsx` (controls + cards, price re-animates on currency change), `free-trial-callout.tsx`, `credits-table.tsx`, `pricing-calculator.tsx` (slider + Select, progress bar, screen-reader summary, "contact us" above the biggest plan, digit grouping by currency), `pricing-faq.tsx` (new shadcn Accordion via `npm run ui:add -- accordion`), `pricing-section.tsx` (home).
  - Landing comparison price, footnote, Agency bullet, hero trial note and final CTA now calculate their numbers from `config/pricing.ts`; `formatPrice()` got an optional decimals argument ($2.9); `siteConfig.links` gained `contact` and `refunds` (used by the footer, calculator and FAQ).
  - Verified: format, lint, typecheck, build pass. `curl` with `x-vercel-ip-country` none/IN → ₹, US/DE → $. Browser: Growth popular, 10/27/60 ads, sign-up links with `?plan=`, yearly switch disabled, USD toggle, calculator (15 → Growth, 100 standard / premium → contact, 5 premium → Growth 91%), FAQ opens with Refund Policy link, home section, no sideways scroll at 390 px, no console errors.
  - Fixed along the way: OneDrive made `.next` folders undeletable → deleted `.next` and rebuilt (documented in Gotchas).
- **Files:** `config/pricing.ts` (new), `config/landing.ts`, `config/site.ts`, `src/app/(marketing)/pricing/page.tsx` (new), `src/components/marketing/{pricing-currency,visitor-currency,pricing-plans,free-trial-callout,credits-table,pricing-calculator,pricing-faq,pricing-skeleton,pricing-section}.tsx` (new), `src/components/ui/accordion.tsx` (new), `src/lib/visitor-currency.ts` (new), `src/app/(marketing)/page.tsx`, READMEs, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands:** none new (the Accordion was added with the existing `npm run ui:add`).
- **New env variables:** none.

### Prompt 9 — 2026-12-17 — Showcase gallery

- **Request:** `/showcase` masonry gallery of sample ads with filters (category, language, aspect ratio, tier Standard/HD/Premium); muted autoplay on hover (desktop) or in view (mobile); click opens a modal player with sound, the hook, the presenter and "Make one like this" (→ `/signup?template=…`); data from a typed config file so items can be added later; same gallery (first 8) on the home page.
- **Done:**
  - `config/showcase.ts`: typed `ShowcaseItem`, filter option lists (as `const`, so TypeScript checks every item), 12 items, page/section copy. Placed in the root `config/` folder with the other config files (instead of `src/config/`).
  - 12 placeholder ads generated with FFmpeg in 9:16, 4:5 and 1:1 with a soft chord as stand-in sound (`public/showcase/`, ~1.2 MB).
  - `showcase-gallery.tsx`: CSS-columns masonry, filter chip groups (`aria-pressed`, live result count, empty state, clear filters), tiles that play on hover/focus with a mouse or in view on touch screens (new `useCanHover` in `src/lib/use-can-hover.ts`); nothing loads until the device type is known.
  - `showcase-player.tsx`: Dialog with the video (sound + controls, autoplay after the click), hook with the right `lang`, presenter, labels, AI-generated note, **Make one like this**; on phones the button is pinned at the bottom.
  - `tier-badge.tsx` (Standard/HD/Premium colours), `showcase-section.tsx` (home section, first 8 + "See all ads"), `/showcase` page with its own `<h1>` (`SectionHeading` got an `as="h1"` option) and page title "Showcase · YourBrand".
  - Hooks follow the script rules (reworded one that implied fake social proof).
  - Verified: format, lint, typecheck, build pass (`/showcase` is static). Browser checks: desktop loads 0 videos until hover, hover plays/pauses; filters give the right counts and empty state; player plays unmuted with controls, correct hook/presenter/template link, `Esc` closes and returns focus; touch phone plays visible tiles, no sideways scroll, player fits; home shows 8 items without filters; reduced motion plays nothing; no console errors.
- **Files:** `config/showcase.ts` (new), `public/showcase/*` (new), `src/app/(marketing)/showcase/page.tsx` (new), `src/components/marketing/{showcase-gallery,showcase-player,showcase-section,tier-badge}.tsx` (new), `src/lib/use-can-hover.ts` (new), `src/components/marketing/section-heading.tsx`, `src/app/(marketing)/page.tsx`, READMEs (incl. `src/lib/README.md`), `DOCUMENTATION.md`.
- **Commands:** none new.
- **New env variables:** none.

### Prompt 8 — 2026-12-17 — Landing sections (features, use cases, languages, comparison, CTA)

- **Request:** Features bento grid (10 features, asymmetric glass cards with hover effects); use-case tabs (Beauty & skincare, Fashion, Food & beverage, Gadgets, Agencies — video, pitch, 3 benefits each); "Speak your customer's language" with an English / Hindi / Hinglish switcher that swaps video and caption; comparison table (brand vs creator UGC $150–500/video vs other AI tools ~$11/talking video vs ours from ~₹200 / $2.9 per standard ad — price, time, languages, variations); final gradient CTA band.
- **Done:**
  - `features-bento.tsx`: 10 cards in a 4-column bento (1 big, 3 wide, 6 small), staggered entrance, hover lift + glow + light + icon tilt; small pictures: presenter avatars + "40+", animated voice waveform (new `animate-wave` in `globals.css`), caption mock, festival chips.
  - `use-cases-tabs.tsx`: accessible tabs (shadcn/Base UI), sample video per tab in a phone frame, pitch, 3 benefits; tabs wrap on small phones.
  - `language-switcher.tsx`: tabs switch the phone video (3 new placeholder clips of the same ad, `public/samples/lang-*.mp4`) and the caption (with correct `lang`); on phones the switcher sits above the video.
  - `comparison-table.tsx`: real `<table>` with caption, row/column headers, highlighted brand column, footnote showing the maths; keyboard-scrollable on small screens with a "Swipe to compare" hint.
  - `final-cta.tsx`: gradient band, drifting light spots (still for reduced motion), Start free + See pricing buttons from `siteConfig`.
  - `phone-frame.tsx`: shared `PhoneFrame` + `VideoChip` for the new video sections.
  - All copy, prices and claims in `config/landing.ts` with notes on how each number is calculated; `languageSamples` in `config/samples.ts`.
  - Checked the numbers: ₹1,999 ÷ 2,000 credits × 200 = ₹199.90 (~₹200), $29 → $2.90; vs ~$11 = ~74% cheaper (matches the hero's "~70%").
  - Verified: format, lint, typecheck, build pass. Browser checks on desktop and 390 px: tabs swap videos, language switch swaps video + caption, CTA links correct, no sideways page scroll, no console errors; reduced motion = posters only, no waveform animation.
- **Files:** `config/landing.ts`, `config/samples.ts`, `public/samples/lang-*.mp4/.jpg` (new), `src/components/marketing/{features-bento,use-cases-tabs,language-switcher,comparison-table,final-cta,phone-frame}.tsx` (new), `src/app/(marketing)/page.tsx`, `src/app/globals.css`, READMEs, `DOCUMENTATION.md`.
- **Commands:** none new.
- **New env variables:** none.

### Prompt 7 — 2026-12-17 — How it works + interactive demo

- **Request:** "How it works" section with 4 animated steps (paste link → pick presenter & language → AI writes hooks & script → ads in 9:16, 4:5, 1:1), plus an interactive fake demo card: on "See it work" a URL types itself, a product card appears, 3 hooks appear one by one, a presenter is selected, then a phone "renders" with a progress bar and plays a sample video. Front-end only, no API calls.
- **Done:**
  - `how-it-works.tsx`: section heading + 4 glass step cards as a real numbered list (`<ol>`), revealed one by one, a gradient line that draws across them on desktop, a small picture per step, hover lift.
  - `demo-card.tsx`: scripted timeline with timers (cleared on replay/unmount); space is reserved so nothing jumps; status line + screen-reader announcements for each step; Replay button; on phones it scrolls the mockup into view when rendering starts; reduced motion shows the finished result straight away (poster, no video).
  - `section-heading.tsx`: reusable eyebrow + title + description for future sections.
  - Copy and demo script in `config/landing.ts` (`howItWorksContent`, `demoContent`); product picture `public/demo/serum.svg`. Hooks written to follow the script rules (no testimonials / medical / income claims).
  - `StaggerChildren` / `StaggerItem` can now render as `ol` / `li`.
  - **Bug fix (from Prompt 6):** with "reduce motion" on, the video wall's pause button caused a React hydration error. It is now hidden with CSS instead of removed.
  - Verified: format, lint, typecheck, build pass. Browser checks on desktop and 390 px: all 7 demo stages run in order, video plays at the end, no API requests, no sideways scroll, no console errors (except the expected 404 prefetches of unbuilt pages); reduced motion jumps to the result.
- **Files:** `config/landing.ts`, `public/demo/serum.svg` (new), `src/components/marketing/{how-it-works,demo-card,section-heading}.tsx` (new), `src/components/marketing/video-wall.tsx`, `src/components/motion/stagger-children.tsx`, `src/app/(marketing)/page.tsx`, READMEs, `CLAUDE.md` (new reduced-motion rule), `DOCUMENTATION.md`.
- **Commands:** none new.
- **New env variables:** none.

### Prompt 6 — 2026-12-17 — Landing hero

- **Request:** Premium hero: headline + sub-headline (AI presenters, Hindi/Hinglish/English, minutes, ~70% cheaper), product-link input + "Generate my ad" (→ `/signup?url=…`), 3-column auto-scrolling video wall of phone mockups with muted looping sample ads from a config array (posters, lazy-load), gradient glow, trust row, stats, Framer Motion entrance animations, reduced motion, perfect on mobile.
- **Done:**
  - `src/components/marketing/hero.tsx` (lowercase to match the other file names) + `hero-form.tsx`, `video-wall.tsx`, `lazy-video.tsx`. Home page now shows the hero.
  - Words in `config/landing.ts`; sample ads in `config/samples.ts`.
  - Generated 9 placeholder sample ads with FFmpeg (`public/samples/sample-01…09.mp4` + `.jpg` posters, ~540 KB total), labelled "Sample ad – replace me".
  - Form accepts links with or without `https://`, validates them with zod (must have a real domain), shows an accessible error, then routes to `/signup?url=…`.
  - Video wall: seamless CSS marquee (new `animate-marquee-up` in `globals.css`), 3 speeds, middle column offset, fade at top/bottom, glow behind, "AI" label + language chip on each phone, pause/play button.
  - Videos load and play only while visible; none for reduced-motion or data-saver visitors.
  - Changed the trial note to "3 watermarked ads" (removed "no card needed": payments aren't decided).
  - Verified: lint, typecheck, build pass. Browser checks: 9 of 18 video slots load on desktop (only visible ones), columns move and stop with the pause button, invalid link shows the error, valid link routes correctly, no sideways scroll at 320/390 px, reduced motion = no videos and no animation.
- **Files:** `config/landing.ts`, `config/samples.ts` (new), `public/samples/*` (new), `src/components/marketing/{hero,hero-form,video-wall,lazy-video}.tsx` (new), `src/app/(marketing)/page.tsx`, `src/app/globals.css`, READMEs, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands:** none new.
- **New env variables:** none.

### Prompt 5 — 2026-12-16 — Marketing layout (navbar + footer)

- **Request:** Marketing layout with a sticky glass navbar (links, Log in, gradient Start free, more opaque on scroll, animated full-screen mobile menu) and a full footer (brand, product / use-case / company / legal links, social icons, "Made in India 🇮🇳", copyright year), using `src/components/ui` and `config/site.ts`.
- **Done:**
  - `config/site.ts`: added `links`, `nav`, `auth`, `footer` (product, useCases, company, legal) and `madeIn`.
  - `src/app/(marketing)/layout.tsx`: skip-to-content link + `Navbar` + page + `Footer`. Moved the home page into `(marketing)` so it uses this layout, and turned it into a temporary hero.
  - `Navbar`: sticky, glass, turns more solid after 12px of scroll (Motion `useScroll`), highlights the current page (`aria-current`).
  - `MobileMenu`: full-screen Sheet (accessible dialog), links stagger in, Log in / Start free at the bottom, closes on link tap / ✕ / Esc.
  - `Footer`: 4 link columns, social icons (custom SVGs), cached current year, SVG India flag.
  - Added the shadcn `Sheet` component (restyled backdrop, 40px close button).
  - Made `npm run ui:add` safe: it no longer stops to ask about overwriting, keeps our restyled components, and removes the `cn` / `next-themes` packages automatically.
  - Verified: lint, typecheck, build pass. Browser checks: navbar turns solid on scroll; menu opens, traps focus, closes with Esc; no sideways scrolling at 390px; footer shows 22 links and the year.
- **Files:** `config/site.ts`, `src/app/(marketing)/layout.tsx` (new), `src/app/(marketing)/page.tsx` (moved from `src/app/page.tsx`), `src/components/marketing/{navbar,mobile-menu,footer,logo,social-icons}.tsx` (new), `src/components/ui/sheet.tsx` (new), `scripts/ui-add.mjs`, READMEs, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands:** none new.
- **New env variables:** none.

### Prompt 4 — 2026-12-16 — Configuration (env variables + client stubs)

- **Request:** `.env.example` with every variable and where to find it; `src/lib/env.ts` validating env vars with zod (server vs public, clear errors); typed empty client files with TODOs; a beginner checklist for getting each key (given in chat).
- **Done:**
  - `.env.example` lists all 20 variables, each with a comment saying exactly where to find it. Copied to `.env.local` (empty, ignored by Git) for you to fill in.
  - `src/lib/env.ts`: zod schemas split into `publicEnv` (browser-safe) and `serverEnv` (server only). Variables are checked when first used, so the site keeps working while keys are missing; errors name the variable and how to fix it. Sentry and PostHog are optional (off when empty).
  - `npm run env:check` (`scripts/check-env.ts`) checks all variables at once.
  - Renamed `NEXT_PUBLIC_SITE_URL` → `NEXT_PUBLIC_APP_URL` (your name for it); `siteConfig.url` now reads it via `publicEnv`.
  - Used `NEXT_PUBLIC_SENTRY_DSN` instead of `SENTRY_DSN` so browser errors can be reported too.
  - Typed stub files with TODOs: `src/lib/supabase/{client,server,admin}.ts`, `src/lib/r2.ts`, `src/lib/redis.ts`, `src/lib/email.ts`, `src/lib/providers/{fal,prodia,openrouter}.ts`. Server ones start with `import "server-only"`.
  - Installed `server-only`. Added `allowImportingTsExtensions` to `tsconfig.json` (lets the check script import `env.ts`).
  - Checked current dashboards: Supabase has new publishable/secret keys (old anon/service_role still work for now); Prodia API tokens need a **Pro subscription**.
  - Added env rules to `CLAUDE.md`.
  - Verified: lint, typecheck, build pass; `env:check` correctly reports missing and invalid values.
- **Files:** `.env.example`, `.env.local` (not in Git), `src/lib/env.ts`, `src/lib/supabase/*`, `src/lib/r2.ts`, `src/lib/redis.ts`, `src/lib/email.ts`, `src/lib/providers/*.ts`, `src/lib/README.md`, `scripts/check-env.ts`, `config/site.ts`, `tsconfig.json`, `package.json`, `package-lock.json`, `CLAUDE.md`, `DOCUMENTATION.md`.
- **Commands:** `npm install` (new package `server-only`), `npm run env:check`.
- **New env variables:** all of section 5. `NEXT_PUBLIC_SITE_URL` was renamed to `NEXT_PUBLIC_APP_URL`.

### Prompt 3 — 2026-12-16 — Design system

- **Request:** Build the design system: `config/site.ts`, theme colours, fonts, 17 restyled components, motion helpers, hidden `/design` review page.
- **Done:**
  - `config/site.ts` with brand name, tagline, support email, social links (placeholders marked TODO), `currencyForCountry()` and `formatPrice()`. Layout title/description and the home page now read from it. Added the `@config/*` import alias.
  - Theme in `globals.css`: near-black background, surface + elevated surface, borders, muted text, violet→cyan brand gradient, success/warning/danger, as CSS variables and Tailwind tokens. Added `bg-brand-gradient`, `text-brand-gradient`, `glass`, `glow-brand` classes. Dark only.
  - Fonts: Space Grotesk (headings) and Inter (body) via `next/font` (Clash Display isn't on Google Fonts, so Space Grotesk was used).
  - Added and restyled 16 shadcn components plus the existing Button: gradient/glow buttons, glass cards, tier badges (`fast`, `hd`, `premium`, `new`), 40px touch-friendly inputs, gradient progress/switch/slider, dark tooltips, toasts. Slider got a `thumbLabel` prop for screen readers.
  - Motion helpers: `MotionProvider` (respects reduced motion app-wide), `FadeIn`, `StaggerChildren`/`StaggerItem`, `AnimatedGradient` (pure CSS), `GlowCursor` (mouse only, off for reduced motion).
  - Hidden `/design` page (`noindex`) showing every colour, font, component and animation.
  - `npm run ui:add` script; removed the `cn` and `next-themes` packages shadcn tried to add.
  - Created `.env.example` with `NEXT_PUBLIC_SITE_URL` (renamed to `NEXT_PUBLIC_APP_URL` in Prompt 4).
  - Added design-system rules to `CLAUDE.md`.
  - Verified: lint, typecheck, build pass; checked `/design` in a headless browser at desktop and 390px phone width; confirmed page loads JavaScript, toasts appear and scroll animations play.
- **Files:** `config/site.ts`, `config/README.md`, `tsconfig.json`, `package.json`, `package-lock.json`, `.env.example`, `scripts/ui-add.mjs`, `CLAUDE.md`, `DOCUMENTATION.md`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/design/*` (new), `src/components/motion/*` (new), `src/components/ui/*` (17 components + README).
- **Commands:** `npm install` (if you pull this on another computer), then `npm run dev`.
- **New env variables:** `NEXT_PUBLIC_SITE_URL` (optional locally; renamed in Prompt 4)

### Question — 2026-12-16 — How to check the website

- **Request:** How to check the website that was built.
- **Done:** Expanded section 7 "How to test" with: dev server steps, phone view, production build check (`npm run build` + `npm run start`), code health checks, and common problems.
- **Files:** `DOCUMENTATION.md`
- **Commands:** none new
- **New env variables:** none

### Prompt 2 — 2026-12-16 — Next.js app setup

- **Request:** Create the Next.js app (App Router, TypeScript, Tailwind, ESLint, `src/`, `@/*` alias); install shadcn/ui, Framer Motion, lucide-react, zod, clsx, tailwind-merge; add Prettier with the Tailwind plugin; create the folder structure with READMEs; initialise Git; home page shows "YourBrand — setup works".
- **Done:**
  - Generated a Next.js 16.5.2 app (in a temp folder, because npm package names can't contain spaces/capitals like "I am rich"), named `yourbrand`, and moved it here.
  - Set up shadcn/ui (`base-nova` style). Replaced shadcn's new `cn` package with the classic `clsx` + `tailwind-merge` helper you asked for.
  - Installed `motion` (the new official name of Framer Motion), `zod`, `clsx`, `tailwind-merge`. `lucide-react` came with shadcn.
  - Added Prettier with `prettier-plugin-tailwindcss` (sorts Tailwind classes automatically).
  - Fixed a shadcn glitch where the font variable pointed to itself, so the Geist font now applies.
  - Turned on dark mode site-wide and removed the unused starter images.
  - Created 15 folders, each with a short `README.md`.
  - Initialised Git (branch `main`) with a `.gitignore` (ignores `.env`, `.env*.local`, `node_modules`; keeps `.env.example`) and `.gitattributes` (consistent line endings). First commit `Initial Next.js setup` made on `main` (after your OK).
  - Added to `CLAUDE.md`: follow the Next.js 16 rules in `AGENTS.md`, and run format/lint/typecheck/build before calling a task done.
  - Verified: `npm run lint`, `npm run typecheck` and `npm run build` all pass; the dev server shows the home page.
- **Files:** `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `components.json`, `.prettierrc.json`, `.prettierignore`, `.gitignore`, `.gitattributes`, `AGENTS.md`, `README.md`, `CLAUDE.md`, `DOCUMENTATION.md`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/favicon.ico`, `src/lib/utils.ts`, `src/components/ui/button.tsx`, and 15 folder `README.md` files.
- **Commands:** `npm run dev` to run locally.
- **New env variables:** none

### Prompt 1 — 2026-12-16 — Project brief

- **Request:** Create `CLAUDE.md` as the permanent project brief, and a documentation file that is updated with every prompt.
- **Done:**
  - Created `CLAUDE.md` with the full brief: product, business model, plans, credit pricing and costs, AI models, tech stack, architecture rules, design, and working rules.
  - Added one extra working rule to `CLAUDE.md`: keep `DOCUMENTATION.md` updated after every prompt (so this happens automatically in future sessions too).
  - Created this `DOCUMENTATION.md`.
- **Files:** `CLAUDE.md` (new), `DOCUMENTATION.md` (new)
- **Commands:** none
- **New env variables:** none
