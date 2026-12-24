# LAUNCH.md — Public launch checklist

Tick every box before the site is opened to the public (the private beta can start earlier: see
"Beta" below). Each line says where to do it. Rules behind them live in `CLAUDE.md`; click-by-click
steps for the live site in `DOCUMENTATION.md` → "Going live (production) — step by step".

Written 2026-12-24 (Prompt 48). Re-check anything older than a month: providers change prices and
models.

---

## 0. Before the beta (private, invited testers)

- [ ] The live site works: `DOCUMENTATION.md` → "Going live", steps 0–10, smoke test ticked.
- [ ] Invite codes made at `/admin/invites` (e.g. one per tester group, with a last day).
- [ ] Testers added as **Test users** in Google Cloud (Google Auth Platform → Audience) — until the
      domain exists, they sign in with Google only.
- [ ] A changelog entry for the beta in `config/changelog.ts` (shows on `/changelog` and in
      "What's new").
- [ ] You read `/admin/feedback` (and the feedback emails) every day.

## 1. Legal pages reviewed

- [ ] Every `[placeholder]` in `config/company.ts` replaced: legal name, registered address, CIN,
      GSTIN, court city, Grievance Officer name and phone, reply times you can keep.
- [ ] A lawyer reviewed all 6 pages: `/terms`, `/privacy`, `/refunds`, `/acceptable-use`,
      `/ai-content-policy`, `/grievance` (text in `config/legal/*.ts`, each file starts with a
      "have a lawyer review" note). Ask specifically about the DPDP Rules 2025 (consent, data
      requests, breach notice) and the IT Rules on labelling AI-generated content.
- [ ] `config/legal/privacy.ts`: the list of service providers and how long data is kept match what
      is really used (Supabase, Cloudflare R2, Vercel, Railway, fal.ai, Prodia, OpenRouter, Resend,
      Upstash, Sentry, PostHog, the payment company).
- [ ] `legalLastUpdated` in `config/company.ts` set to the day the reviewed text went live.
- [x] A way to ask for account deletion / a copy of your data that really works: Settings →
      "Your data" (download + delete), and `/admin/users` → "Delete account" for requests by email
      (done 2026-12-24, "Top 10" item 6).
- [ ] After deleting someone on request, also delete their person in PostHog by hand (People →
      search the user id → Delete): analytics events aren't removed by the app.

## 2. Payments live

- [ ] Payment company chosen (e.g. Razorpay for INR / UPI; something for USD) — `CLAUDE.md`: it is
      a paid service, decide it first.
- [ ] Built as a new `PaymentProvider` in `src/server/billing/` and switched on with
      `paymentProviderId` in `config/billing.ts` (no page names the company).
- [ ] Its webhook verified and idempotent (`record_plan_payment` / `record_topup_payment` run once
      per payment reference); tested with the provider's test mode, then one real ₹ payment and
      a refund.
- [ ] GST: invoices with your GSTIN (the provider's or your own), prices on `/pricing` say whether
      GST is included.
- [ ] **Vercel Pro** (Hobby is non-commercial only): `DOCUMENTATION.md` → "Later: moving to Vercel
      Pro" (5-minute cron in `vercel.json`, worker `CRON_SECRET` removed, spend limit).
- [ ] `/refunds` and the pricing FAQ match what the payment company really allows.

## 3. Moderation on

- [ ] `OPENROUTER_API_KEY` set in production: text checks (`checkText()`) refuse when they can't run
      (`moderationUnavailable`), so without it nobody can make an ad — check one script passes.
- [ ] The output check models are on in `/admin/models` (`fal-ai/x-ailab/nsfw`,
      `fal-ai/ffmpeg-api/extract-frame`) and one finished ad went through them (worker log:
      safety check).
- [ ] Every presenter face checked by a person and published (`npm run prod:presenters-generate -- --publish`);
      none resembles a real person. Custom presenter uploads stay off (`config/safety.ts`).
- [ ] Every voice listened to and published (`npm run prod:voices-seed -- --publish`).
- [ ] "Report this ad" works on a share link and reaches `ADMIN_EMAIL`; you know how to turn a
      link off at `/admin/reports` and suspend a user at `/admin/users`.
- [ ] Rate limits on: Upstash Redis set in production (`npm run prod:env-check` has no Upstash
      problem); Turnstile on the email form (site key + secret in Supabase).

## 4. Spending alerts

- [ ] fal.ai: spending controls enabled by fal support, then an alert and a lock (Settings → Usage
      & Billing → Spending Controls). Auto top-up off until you trust the numbers.
- [ ] Prodia: no spending limit in its docs (checked 2026-12-24) — small prepaid balance, weekly look
      at usage.
- [ ] OpenRouter: the production key has a credit limit; small balance, auto top-up off.
- [ ] Railway: workspace usage limit. Cloudflare: R2 usage notification. Vercel Pro: Spend
      Management.
- [ ] `/admin` overview checked daily in the first weeks: provider cost per day vs credits sold
      (`config/admin.ts` → `usdToInr` up to date).

## 5. Backups

- [ ] Supabase production on **Pro** (daily backups kept 7 days; free projects have none and pause
      after a week without use). Consider Point-in-Time Recovery once there are paying customers.
- [ ] One restore tried: Supabase → Database → Backups → restore into a **new** project, open it,
      count a few tables. Write down how long it took.
- [ ] The database schema is in git (`supabase/migrations/`, pushed to GitHub) and the seed scripts
      can rebuild models, voices and presenters.
- [ ] R2 files are the only copy of finished ads: decide whether that is OK (users can re-download;
      a lost file can be re-rendered only while its job files exist).

## 6. Support email

- [ ] Your own domain bought and set up: `DOCUMENTATION.md` → "Later: when you buy a domain"
      (Resend SPF / DKIM / DMARC verified, Supabase sign-in emails from your domain).
- [ ] Real inboxes for `supportEmail` (`config/site.ts`) and `legalEmail`, `abuseEmail`,
      grievance email (`config/company.ts`), all read by someone.
- [ ] `EMAIL_FROM` and `ADMIN_EMAIL` set in production; a welcome email reaches a Gmail tester and
      isn't in spam.
- [x] The contact form on `/contact` saves each message (`/admin/messages`) and emails
      `ADMIN_EMAIL` (Reply-To = the visitor), limited per IP and sender (2026-12-24).
- [ ] Send one test message from `/contact` on the live site: it shows in `/admin/messages`
      and the email reaches `ADMIN_EMAIL` (Reply answers the visitor).
- [ ] Privacy policy mentions what the contact form keeps (name, email, company, message; no
      IP address) and for how long (`config/legal/privacy.ts`, with the lawyer).
- [ ] WhatsApp number in `config/site.ts` (optional; empty hides it).

## 7. Demo videos on the landing page

- [ ] The placeholder clips ("Sample ad - replace me") in `public/samples/` and `public/showcase/`
      replaced with real ads made with the product, each with its poster and, for the showcase, its
      `.vtt` captions file (the test checks it). Paths in `config/samples.ts` / the showcase config.
- [ ] Every claim on the landing page is still true and provable (e.g. "~70% cheaper", prices from
      `config/pricing.ts`, languages).
- [ ] Social links in `config/site.ts` point to real profiles (or are removed).
- [ ] Lighthouse on the production build: Accessibility, Best Practices and SEO 100 on `/`.

## 8. Product checks on the live site

- [ ] One real ad of each tier (Standard, HD, Premium) made in production, in English, Hindi and
      Hinglish; captions in sync (the Hindi word timings are unverified on fal); one translation;
      one image set; one "more hooks" order; one A/B pack download.
- [ ] A failed job refunds its credits (Billing → history shows the refund).
- [ ] Festival dates in `config/templates.ts` cover the next 12 months (lunar festivals: add next
      year's dates every year).
- [x] Standard presenter replaced: `fal-ai/flashtalk` (deprecated) → H3 Max Lip Sync 480p
      (2026-12-24). Still to do: one real Standard ad of each length (15 / 20 / 30 s) in
      production, checking the portrait framing and that a 30 s body isn't cut at 15 s.
- [ ] `CLAUDE.md` §5 models re-checked on fal (ids and prices change).

## 9. Launch day

- [ ] `npm run prod:env-check` clean (no PROBLEM lines; warnings understood).
- [ ] GitHub CI green on `main`; Vercel and Railway deployed from the same commit.
- [ ] Smoke test (`DOCUMENTATION.md` → "Going live", step 10) passed on the real domain.
- [ ] Google sign-in app **published** (not "Testing"), so anyone can sign in.
- [ ] A changelog entry for the launch; free trial and invite codes set as you want them
      (turn beta codes off at `/admin/invites` if they should end).
- [ ] Someone watches Sentry, `/admin/jobs` (stuck jobs) and the feedback inbox for the first 48 hours.

---

## Top 10 things to improve before the public launch

From a review of the whole project on 2026-12-24, most important first.

1. ~~**Replace the Standard presenter model.**~~ Done 2026-12-24: H3 Max Lip Sync at 480p
   (~₹164 per 20 s ad, price kept at 200 credits). Left: test real Standard ads of every length
   (portrait framing, 30 s bodies), and watch the Agency-plan margin (about ₹3 per Standard ad).
2. **Take payments for real.** Today buy buttons show "Payments coming soon" and payments are
   typed in by hand at `/admin/billing`. Integrate a payment company through the
   `PaymentProvider` layer (Razorpay is the usual choice for INR / UPI), with GST invoices, and
   move to Vercel Pro at the same time (Hobby forbids commercial use).
3. **Real demo videos.** The landing page and showcase still play generated placeholders.
   Visitors decide in seconds from these clips: make 6–9 real ads with the product (Indian
   presenters, Hindi / Hinglish, festival templates) and replace them, with captions.
4. **Finish the legal side.** `config/company.ts` is full of `[placeholders]` (company name, CIN,
   GSTIN, address, Grievance Officer), and the 6 legal pages are templates waiting for a lawyer.
   This is required for an Indian company selling online (IT Rules, DPDP Rules, consumer rules).
5. **Own domain, real inboxes** ~~and a working contact form~~. Without a domain, emails reach
   only you, sign-in codes can't reach customers and `support@yourbrand.com` isn't a real inbox.
   The contact form was fixed on 2026-12-24 (saved + emailed, read in `/admin/messages`); the
   domain and inboxes are still to do when you buy the domain.
6. ~~**Account deletion and data export.**~~ Done 2026-12-24: Settings → "Your data" downloads a
   ZIP of everything (ads, photos, logos, images + `account.json`) and deletes the account
   (typed email; rows, R2 folders and sign-in; paid workspaces are closed with their payment
   records kept for tax law). Admins can do the same at `/admin/users`. Left for you: the lawyer
   checks the new lines in the Privacy and Refund pages, and PostHog persons are deleted by hand.
7. **Backups and a restore drill.** Production should be on Supabase Pro (daily backups) before
   anyone pays, with one restore tried. Files live only in R2: decide how much of that is
   acceptable.
8. **Render capacity.** The worker renders one task at a time on one Railway instance; every ad
   makes several tasks (formats × versions), so a launch-day rush will queue. Time a few ads made
   at once in production, then add a second replica (the task claiming is already safe for
   several workers) or render formats in parallel, and watch Railway's cost.
9. **Prove Hindi quality.** Hindi caption word timings come from a speech-to-text model whose Hindi
   code isn't listed on fal (unverified), and lip-sync behaviour with uneven audio isn't
   documented. Make 10 real Hindi and Hinglish ads, check captions and lips by eye, and fix
   before marketing "Hindi ads" as the headline feature.
10. **Watch costs and uptime automatically.** Prodia has no spending cap, fal's needs support to
    switch on, and nothing alerts you when the site is down or a provider fails all jobs. Add
    Sentry alert rules (new issue, error spike), an uptime check of `/` and the worker, and a
    daily cost-vs-credits look at `/admin` (an email from the billing cron would make it
    automatic).
