# src/components/presenters

The AI presenter library at `/app/presenters` (page: `src/app/(dashboard)/app/presenters/page.tsx`;
favourite action `setPresenterFavorite` in `actions.ts` next to it). Presenters are made by
`npm run presenters:generate` (see `scripts/README.md`).

- `presenter-browser.tsx` — filters (gender, age, region, setting, language, favourites), result
  count, Clear filters, the grid; favourites change at once and are saved in the background. Client.
- `custom-presenter-card.tsx` — "Your own presenter: Coming soon with consent verification" (no
  upload exists; `customPresenters` in `config/safety.ts`). On `/app/presenters` and wizard step 3.
- `presenter-card.tsx` — one 9:16 card: portrait, **AI** label, ♥ favourite, name and tags; the
  idle clip plays on mouse hover or with ▶ (muted, loaded only when played, never automatic for
  reduced-motion users). Client.
