# src/app/api

Route Handlers (server-only HTTP endpoints).

Built:

- `api/uploads` — POST: signed link for a browser upload (sign-in, workspace and file checks; rate
  limited per user and IP → 429 + `Retry-After`).
- `api/webhooks/fal` — POST from fal when a job ends (our token + fal signature) → outputs to R2, commit / refund.
- `api/webhooks/prodia` — POST with our token: asks Prodia about the job (Prodia has no webhooks).
- `api/webhooks/fal` also moves the job's ad forward after answering (`advanceAfterJob`, via `after()`).
- `api/cron/emails` — GET daily (Bearer `CRON_SECRET`): on days 1–3 of a month queues last month's
  summaries, then sends waiting emails and retries failed ones (`src/server/email-queue.ts`).
- `api/email/unsubscribe` — POST `?token=…`: one-click unsubscribe (List-Unsubscribe header, signed
  token); GET goes to the `/email/unsubscribe` page.
- `api/cron/billing` — GET daily (Bearer `CRON_SECRET`): plans whose month ended become "payment
  due" / ended, and credits whose time is up expire (`runBillingMaintenance`).
- `api/webhooks/billing` — POST from the payment company → `getPaymentProvider().handleWebhook()`
  (404 while payments are manual).
- `api/cron/sync-jobs` — GET every 5 minutes (Bearer `CRON_SECRET`): finishes Prodia and stuck jobs, then
  moves forward every ad still being made.
- `api/worker/safety-check` — POST from the render worker (Bearer `WORKER_SECRET`, `{ taskId, key }`):
  the output safety check of a finished ad's poster frame → `{ allowed }` (5xx = couldn't check).
- `api/worker/callback` — POST from the render worker (`/worker`, Bearer `WORKER_SECRET`, `{ taskId }`):
  saves the finished ad's poster, length and AI label (`src/server/renders.ts`).
- `api/ads/[adId]/ab-pack` — GET (signed-in user; reads through Row Level Security): "Download A/B
  pack", a ZIP of every finished ad in every format (`glow-serum_hook1_9x16.mp4`, …) + a CSV of
  their hooks, streamed from R2 while it downloads (`src/lib/ab-pack.ts`, `src/lib/zip-stream.ts`).
- `api/ads/[adId]/download` — GET `?variant=<id>&format=9:16` (signed-in user, RLS): one finished
  video as a download, named like the A/B pack (`src/server/ad-files.ts`).

API keys are used only here and in `src/server`. Never in the browser.
