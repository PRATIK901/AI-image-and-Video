# config

Plain settings files that are not secrets.

- `site.ts` — brand name, tagline, support email, social links, currency logic
  (`currencyForCountry`, `formatPrice`). Import with `import { siteConfig } from "@config/site"`.
  **Every place that shows the brand name must read it from here.**

- `landing.ts` — landing-page words: hero (headline, form, trust row, stats), How it works steps, and the fake demo script (product, hooks, presenters).
- `samples.ts` — sample ads for the hero video wall (video + poster paths in `public/samples/`).

Coming later: plan definitions (Starter / Growth / Agency / trial), supported languages, hook
styles, festival templates, aspect ratios.

Model IDs, costs and credit prices live in the database `models` table, not here.
