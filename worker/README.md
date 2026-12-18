# worker

The render worker: a separate Node.js + FFmpeg service, deployed on Railway with Docker.
It assembles the final ad: presenter clip + B-roll + captions + logo + music + end card,
then uploads the result to Cloudflare R2.

It has its own `package.json` and is not part of the Next.js app.

**Input (already created by the app, Prompt 28):** one row in `render_tasks` per ad and format
(status `queued`). Its `input` is `RenderTaskInput` (`src/lib/generation-inputs.ts`, `version: 1`):
the hook's and the body's voice-over + presenter clip files (R2 key + URL + seconds), the B-roll
clips, the hook / body / CTA texts, caption style, music mood, end card on/off, brand kit (logo
keys, colours, font, CTA, end-card style, links), watermark flag, `aiLabel: true` and the format.
Play order: hook, then body (B-roll cut over the body), then the end card. The worker claims a
task, renders, uploads to `storageKeys.render(...)`, and sets the task `succeeded` with
`output_key` (or `failed` with `error`); a trigger then updates the ad's status.
