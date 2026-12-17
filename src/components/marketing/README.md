# src/components/marketing

Components used only on the public website.

- `navbar.tsx` — sticky glass navbar; becomes more solid when you scroll. Links come from `siteConfig.nav`.
- `mobile-menu.tsx` — full-screen menu for phones (accessible dialog: Esc closes it, focus stays inside).
- `footer.tsx` — brand, link columns, social icons, copyright year, "Made in India" line.
- `logo.tsx` — brand mark + name, links home.
- `social-icons.tsx` — Instagram / YouTube / X / LinkedIn icons (lucide v1 has no brand logos).
- `hero.tsx` — landing hero: headline, product-link form, trust row, stats, video wall. Words in `config/landing.ts`.
- `hero-form.tsx` — "Paste your product link" + "Generate my ad"; checks the link and goes to `/signup?url=…`.
- `video-wall.tsx` — 3 columns of phone mockups scrolling upward at different speeds, with a pause button.
- `lazy-video.tsx` — muted looping video that only loads/plays while on screen (poster until then).
- `section-heading.tsx` — eyebrow + big title + description used at the top of each landing section.
- `how-it-works.tsx` — "How it works": 4 animated step cards, then the demo card.
- `demo-card.tsx` — interactive fake demo ("See it work"): front-end animation only, script in `config/landing.ts`.
- `features-bento.tsx` — features "bento" grid of glass cards with hover effects.
- `use-cases-tabs.tsx` — category tabs: sample video, pitch, 3 benefits each.
- `language-switcher.tsx` — "Speak your customer's language": English / Hindi / Hinglish swaps video + caption.
- `comparison-table.tsx` — brand vs creator UGC vs other AI tools (values in `config/landing.ts`).
- `final-cta.tsx` — closing gradient call-to-action band.
- `phone-frame.tsx` — reusable 9:16 phone mockup (`PhoneFrame`) and video label pill (`VideoChip`).
- `showcase-gallery.tsx` — masonry gallery with filters; tiles play on hover (mouse) or in view (touch). `maxColumns={3}` for short lists.
- `showcase-player.tsx` — modal player with sound, hook, presenter and "Make one like this".
- `showcase-section.tsx` — home-page section: first 8 showcase ads + "See all ads".
- `tier-badge.tsx` — Standard / HD / Premium badge.
- `pricing-currency.tsx` — `CurrencyProvider`, `useCurrency()` and the ₹ / $ `CurrencyToggle`.
- `visitor-currency.tsx` — server component that picks INR/USD from the visitor's country. Always wrap it in `<Suspense>`.
- `pricing-plans.tsx` — `PlanControls` (currency + yearly switch) and `PlanCards`.
- `pricing-calculator.tsx` — "Which plan do I need?" slider + quality select.
- `credits-table.tsx`, `free-trial-callout.tsx`, `pricing-skeleton.tsx` — pricing page parts.
- `faq-accordion.tsx` — `FaqAccordion` (pricing + use-case FAQs) and `faqAsText()` for FAQPage JSON-LD.
- `pricing-section.tsx` — home-page pricing section.
- `contact-form.tsx` — contact form; checks fields with zod (`src/lib/validation/contact.ts`), email sending comes later.

All names and links are read from `config/site.ts`.

Coming later: pricing table, feature grid, FAQ.

- `use-case-content.tsx` + `use-case-skeleton.tsx` — body of `/use-cases/[slug]` (reads the slug inside `<Suspense>`) and its loading placeholder.
- `blog-post-content.tsx` + `blog-post-skeleton.tsx` — same for `/blog/[slug]`.
