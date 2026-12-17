# scripts

Developer scripts run from the terminal (never deployed). They run with Node.js 22 directly
(TypeScript is understood natively) through npm scripts, which also load `.env.local`:

- `check-env.ts` — `npm run env:check`: lists missing / invalid env variables.
- `seed-models.ts` — `npm run db:seed-models`: writes the AI model catalog (ids, our USD cost,
  credit prices) and the ad tier presets into the database. Safe to run again.
- `ui-add.mjs` — `npm run ui:add -- <name>`: adds a shadcn component and fixes its imports.

Scripts can't use the `@/` import shortcut or files marked `server-only`; import with relative
paths ending in `.ts` (e.g. `../src/lib/env.ts`).
