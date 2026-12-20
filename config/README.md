# config

Plain settings files that are not secrets.

- `site.ts` — brand name, tagline, support email, social links, currency logic
  (`currencyForCountry`, `formatPrice`). Import with `import { siteConfig } from "@config/site"`.
  **Every place that shows the brand name must read it from here.**

- `landing.ts` — all landing-page words, prices and claims: hero, How it works, demo script, features, use cases, languages, comparison table, final CTA. Notes beside each price explain how to keep it provable.
- `pricing.ts` — plans, prices (₹ and $), credits, credit costs, free trial and helpers. The single source of truth for every price on the site (and later billing).
- `company.ts` — company legal details (`[placeholders]` to fill in before launch), grievance officer, About and Contact page words.
- `legal/` — the text of the six legal pages, one file per page (templates — a lawyer must review them).
- `use-cases.ts` — content of the SEO landing pages `/use-cases/<slug>` (slugs + labels are in `site.ts` → `useCasePages`).
- `blog.ts` — blog post list (title, date, description, tags); the texts are in `src/content/blog/`.
- `showcase.ts` — showcase gallery items (typed) + filter options + page words. Files in `public/showcase/`. See DOCUMENTATION.md → "Adding a showcase ad".
- `samples.ts` — sample ads (video wall, use-case tabs, demo) and `languageSamples` (the same ad in 3 languages). Files in `public/samples/`.

- `onboarding.ts` — sign-in texts, code length, onboarding choices (roles, categories, countries) and declarations.
- `app.ts` — the signed-in app: sections (sidebar, phone tabs, "More"), `appHref()` / `appTitle()`, `brandKitHref()`, `productHref()`, `adHref()` (an ad's status page), `createAdHref({ product, template, draft })`, home checklist steps.
- `limits.ts` — abuse limits: rate limits per plan and per IP (generate, scripts, import, uploads),
  sign-in codes per IP / email, free trials per IP a day (passed to `complete_onboarding`).
- `billing.ts` — billing screens and rules: payment provider in use (`"manual"`), low-credit
  threshold, renewal grace days, the "Payments coming soon" texts, credit-history filters and labels.
  Prices, top-up packs and how long credits last (`topUpPacks`, `creditValidity`) are in `pricing.ts`.
- `admin.ts` — admin panel: ₹ per $ for the overview (`usdToInr`), when a job counts as stuck,
  page size, chart days, the menu (`adminNav`, `adminHref()`) and suspend reasons.
- `emails.ts` — email switches people can turn off (`emailCategories`, also columns of the database
  table `email_preferences`), sending rules (tries, batch sizes, low-credit email once a week,
  monthly summary days) and the preferences / unsubscribe texts.
- `safety.ts` — the visible "AI-generated" label default (on for India), "Report this ad" reasons
  (match the database enum `report_reason`) and limits, custom presenters ("coming soon").
- `commands.ts` — command palette (extra search words, quick actions) and the wizard's shortcut list.
- `templates.ts` — ad templates: 17 recipes that prefill the create-ad wizard (category, season dates for "Trending now", preview, copy, hook styles, tone, music, captions, end-card text, B-roll directions). Trending logic: `src/lib/templates.ts`.
- `brand-kit.ts` — brand-kit editor choices: curated caption fonts (with Hindi support flag), CTA presets, end-card styles, tones of voice (with preview captions), defaults for a new kit, `MAX_BRAND_KITS`. Tones and end-card styles are also checked by the database.
- `voices.ts` — voice languages, genders, styles, MiniMax language boosts, the speed range of the voice picker (0.9–1.15×) and the most characters per voice-over. Styles and boosts are checked by the database too.
- `labels.ts` — `labelOf()`: the label of a tag value (used by presenters and voices).
- `presenters.ts` — presenter tags: genders, age ranges, regions, settings (with the scene the image model is given), vibes, ad languages. The database checks the same values.
- `hooks.ts` — the hook library: 8 hook styles with a description and example (shown in the create-ad wizard, step 2) and `guidance` (rules for the script writer, incl. no fake testimonials / medical / income claims).
- `scripts.ts` — script languages (English, Hindi, Hinglish: writing rules and speaking speed in words per second), ad lengths (15 / 20 / 30 s) and script limits (hooks per script, hook seconds, character limits).
- `products.ts` — product limits (name, benefits, pain points, photos per product, photos copied per import, imports per hour), currencies in the product form, the shops named in the "Add product" dialog. The database checks the same limits.

- `generation.ts` — making an ad: the 4 timeline stages, typical seconds per stage (estimates for "N min left"; tune after real runs), the B-roll `negative_prompt` and fallback prompts, `MAX_BROLL_CLIPS`.
- `ad-style.ts` — the create-ad wizard: its 7 steps, the 5 caption styles, music moods, video formats (9:16 first), hook variations (1–5) and which sample ad shows each tier.

Model IDs, costs and credit prices live in the database `models` table, not here.
