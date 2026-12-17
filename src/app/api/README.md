# src/app/api

Route Handlers (server-only HTTP endpoints).

Built:

- `api/uploads` — POST: signed link for a browser upload (sign-in, workspace and file checks).

Planned:

- `api/generate` — checks moderation, reserves credits, submits the job to fal/Prodia with a
  webhook URL, returns a job id. It never waits for the video.
- `api/webhooks/fal`, `api/webhooks/prodia` — verify the request, mark the job done, copy the file
  to R2, refund credits if the job failed.
- `api/webhooks/billing` — payment provider events (provider not chosen yet).

API keys are used only here and in `src/server`. Never in the browser.
