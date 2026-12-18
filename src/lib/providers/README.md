# src/lib/providers

All AI provider calls (server-only: these files use API keys). Checked against the providers'
docs on 2026-12-17 — see DOCUMENTATION.md → "AI providers".

| File            | What it does                                                                                          |
| --------------- | ----------------------------------------------------------------------------------------------------- |
| `types.ts`      | `AIProvider` (submit / getStatus / getResult), `JobStatus`, `JobResult`, `ProviderError`              |
| `index.ts`      | `getProvider("fal" \| "prodia")`                                                                      |
| `fal.ts`        | fal.ai queue API (official `@fal-ai/client`), `runFal()` (short calls that wait), `parseFalWebhook()` |
| `prodia.ts`     | Prodia async jobs (polled: no webhooks) + `runProdiaJob()` (direct call for quick images)             |
| `openrouter.ts` | `generateJson()`: text in a checked JSON shape (scripts, hooks), with token cost                      |
| `http.ts`       | shared `fetch` that turns provider errors into `ProviderError`s                                       |

- Model ids and prices come from the database `models` table, never hard-coded.
- Imports here end in `.ts` and don't use `@/`, so `scripts/test-providers.ts` can run them with
  plain Node.js (`npm run providers:test`).
- Tests: `*.test.ts` next to each file (fake provider answers, no money spent).
