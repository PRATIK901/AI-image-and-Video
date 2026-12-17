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

All names and links are read from `config/site.ts`.

Coming later: pricing table, feature grid, FAQ.
