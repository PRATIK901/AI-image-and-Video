# Ad templates

Cards for the ad templates in `config/templates.ts` (recipes that prefill the create-ad wizard).

- `template-card.tsx` — one template: muted preview video (`LazyVideo`), "Trending now" badge, copy,
  what it fills in, and "Use template" (→ `createAdHref({ template })`).
- `template-grid.tsx` — a grid of cards with Pause / Play for the previews (still for reduced
  motion) and, on `/app/templates`, category filters.

Used by `/app/templates` and the `/app` home (`HomeFestivals` in `dashboard/home/home-sections.tsx`).
When a template is trending, what it fills into a draft: `src/lib/templates.ts`.
