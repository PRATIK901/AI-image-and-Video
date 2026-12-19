# src/lib

Shared helpers and service clients.

| File                       | Where it can run                                  | Purpose                                                                                                                                                           |
| -------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils.ts`                 | anywhere                                          | `cn()` class-name helper                                                                                                                                          |
| `use-can-hover.ts`         | browser (client components)                       | `useCanHover()`: mouse device vs touch device                                                                                                                     |
| `visitor-currency.ts`      | server                                            | `getVisitorCurrency()`: INR/USD from Vercel's `x-vercel-ip-country` header                                                                                        |
| `validation/contact.ts`    | both                                              | zod rules for the contact form (`contactSchema`), shared with the future email Server Action                                                                      |
| `validation/auth.ts`       | both                                              | zod rules for the email and the 6-digit code                                                                                                                      |
| `validation/onboarding.ts` | both                                              | zod rules for the 3 onboarding steps                                                                                                                              |
| `validation/brand-kit.ts`  | both                                              | zod rules for the brand-kit editor (cleans up website / Instagram)                                                                                                |
| `validation/product.ts`    | both                                              | zod rules for the product forms ("Upload manually" and the product editor)                                                                                        |
| `product-extract.ts`       | anywhere                                          | Reads product details from page HTML: JSON-LD, OpenGraph, Shopify JSON, Amazon markup (no network)                                                                |
| `network-address.ts`       | server                                            | `isPublicAddress()` / `isInternalHostname()`: which addresses the server may fetch (SSRF protection)                                                              |
| `validation/script.ts`     | both                                              | zod rules for the wizard's script settings and "New hook"                                                                                                         |
| `presenter-generation.ts`  | scripts (plain Node) + tests                      | Presenter image / idle-clip prompts and fal inputs, run plan and cost estimate (no network)                                                                       |
| `voice-seeding.ts`         | scripts (plain Node) + tests                      | Voice sample lines, which voices a seeding run makes and its cost (no network)                                                                                    |
| `presenter-filters.ts`     | anywhere                                          | Filters of the presenter library (gender, age, region, setting, language, favourites)                                                                             |
| `presenter-recommend.ts`   | anywhere                                          | `productCategory()` (from a product's words) and `recommendPresenters()` (3 fitting presenters)                                                                   |
| `ad-draft.ts`              | anywhere                                          | The create-ad draft (`adDraftSchema`, `readAdDraft`), what each step still needs, `adOrder()` for pricing                                                         |
| `use-ad-progress.ts`       | browser (client components)                       | `useAdProgress(projectId, initial)`: live ads, step jobs and render tasks of an ad project (Supabase Realtime)                                                    |
| `ad-plan.ts`               | anywhere                                          | An ad's steps (`planSteps`: body once, hook per ad, B-roll, optional "words"), `creditsPerStep`, `variantTimeline`, `secondsLeft`                                 |
| `generation-inputs.ts`     | anywhere                                          | What presenter / B-roll / speech-to-text models get (checked on fal 2026-12-18), `jobFile` / `jobSeconds` / `jobWords`, `RenderTaskInput` (the worker's contract) |
| `variations.ts`            | anywhere                                          | `unusedHooks()` / `hookKey()`: which script hooks aren't ads yet (Make more variations)                                                                           |
| `ab-pack.ts`               | anywhere                                          | A/B pack file names (`glow-serum_hook1_9x16.mp4`), its CSV (`packCsv`), `abPackHref()`                                                                            |
| `zip-stream.ts`            | server (route handlers)                           | `zipStream(files)`: a ZIP built while it downloads (fflate, files stored, opened one by one)                                                                      |
| `captions.ts`              | anywhere                                          | `readCaptions()`: the caption lines saved on an ad, read safely (caption editor + server)                                                                         |
| `script-timing.ts`         | anywhere                                          | Speaking time of a script, too-long warnings, word targets for the writer                                                                                         |
| `products.ts`              | anywhere                                          | `formatProductPrice()`: "₹1,299", "AED 49"                                                                                                                        |
| `palette.ts`               | both (`paletteFromImage` browser only)            | Main colours of a logo (`extractPalette`), contrast helpers (`readableOn`, `contrastRatio`)                                                                       |
| `brand-kit.ts`             | both                                              | `endCardLook()`, `captionHighlight()`, `displayWebsite()`: how a kit looks on an ad (preview + renderer)                                                          |
| `redirects.ts`             | anywhere                                          | `safeNextPath()`, protected paths, `appHomeHref()` (keeps ?url= / ?plan=)                                                                                         |
| `product-url.ts`           | anywhere                                          | `normalizeProductUrl()`: checks a pasted product link                                                                                                             |
| `seo.ts`                   | both                                              | `pageMetadata()` for every page + JSON-LD builders (Organization, SoftwareApplication, FAQPage, BlogPosting)                                                      |
| `og-image.tsx`             | server                                            | `renderOgImage()`: the branded share image (next/og)                                                                                                              |
| `brand-mark.tsx`           | both                                              | Brand colours + logo tile for generated images (icons, share images)                                                                                              |
| `env.ts`                   | anywhere (`publicEnv`), server only (`serverEnv`) | Checked environment variables                                                                                                                                     |
| `supabase/client.ts`       | browser                                           | Supabase client for client components                                                                                                                             |
| `supabase/server.ts`       | server                                            | Supabase client acting as the logged-in user                                                                                                                      |
| `supabase/admin.ts`        | server                                            | Supabase client that bypasses RLS (webhooks, admin)                                                                                                               |
| `supabase/types.ts`        | anywhere                                          | Database types, generated by `npm run db:types` — don't edit by hand                                                                                              |
| `r2.ts`                    | server                                            | Cloudflare R2: upload, stream from a URL, signed upload links, public links (`publicUrlOrNull`), delete                                                           |
| `uploads.ts`               | both                                              | Upload rules (types, sizes), bucket folders, key helpers, `sniffImageType()` (real type from the bytes)                                                           |
| `redis.ts`                 | server                                            | Upstash Redis rate limits                                                                                                                                         |
| `email.ts`                 | server                                            | Resend email                                                                                                                                                      |
| `providers/`               | server                                            | AI providers: `getProvider()` (fal, Prodia jobs), `generateJson()` (OpenRouter text) — see its README                                                             |

Files that start with `import "server-only";` hold secrets. If a client component ("use client")
imports one by mistake, the build fails on purpose, so secrets can never reach the browser.

Business logic (credits, jobs, billing) goes in `src/server`, which uses these clients.

- `use-job-status.ts` — `useJobStatus(jobId)`: live status of one AI job in the browser
  (Supabase Realtime, members of the workspace only).
- `credit-estimate.ts` — credit price of an ad order (pure maths, also usable in the browser);
  `src/server/credits.ts` → `estimateCredits()` feeds it the prices from the `models` table.
