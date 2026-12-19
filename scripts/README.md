# scripts

Developer scripts run from the terminal (never deployed). They run with Node.js 22 directly
(TypeScript is understood natively) through npm scripts, which also load `.env.local`:

- `check-env.ts` — `npm run env:check`: lists missing / invalid env variables.
- `seed-models.ts` — `npm run db:seed-models`: writes the AI model catalog (ids, our USD cost,
  credit prices) and the ad tier presets into the database. Safe to run again. Stops (writes
  nothing) when `/admin/models` changed on / off, credits, cost, order, badge or a preset: copy
  the change into the file, or `npm run db:seed-models -- --overwrite`.
- `generate-presenters.ts` — `npm run presenters:generate -- [--dry-run] [--videos] [--only=a,b]
[--force] [--publish]`: AI presenter portraits (and idle clips) from `presenter-roster.ts` on
  fal → R2 + `presenters` table. Prints the cost and asks "yes" first. Details in DOCUMENTATION.md.
- `presenter-roster.ts` — the 40 invented presenters the generator makes.
- `seed-voices.ts` — `npm run voices:seed -- [--dry-run] [--only=id,…] [--force] [--publish]`:
  sample lines for the voices in `voice-catalog.ts` (MiniMax on fal) → R2 + `voices` table.
  Prints the cost and asks "yes" first. Details in DOCUMENTATION.md.
- `voice-catalog.ts` — the 15 voices the seeder adds.
- `test-providers.ts` — `npm run providers:test [-- fal|prodia|openrouter]`: one cheap real call
  to each AI provider, prints results and cost (needs the API keys).
- `ui-add.mjs` — `npm run ui:add -- <name>`: adds a shadcn component and fixes its imports.

Scripts can't use the `@/` import shortcut; import with relative paths ending in `.ts` (e.g.
`../src/lib/env.ts`). To load files marked `server-only`, run Node with `--conditions=react-server`
(see the `providers:test` npm script).
