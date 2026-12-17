# src/app/api

Route Handlers (server-only HTTP endpoints).

Built:

- `api/uploads` — POST: signed link for a browser upload (sign-in, workspace and file checks).
- `api/webhooks/fal` — POST from fal when a job ends (our token + fal signature) → outputs to R2, commit / refund.
- `api/webhooks/prodia` — POST with our token: asks Prodia about the job (Prodia has no webhooks).
- `api/cron/sync-jobs` — GET every 5 minutes (Bearer `CRON_SECRET`): finishes Prodia and stuck jobs.

Planned:

- `api/generate` — builds an ad order and starts its jobs with `createJob()` (src/server/jobs.ts),
  returns the job ids. It never waits for the video.
- `api/webhooks/billing` — payment provider events (provider not chosen yet).

API keys are used only here and in `src/server`. Never in the browser.
