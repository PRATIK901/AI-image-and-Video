# src/lib/providers

One thin wrapper per AI provider (fal.ai, Prodia, OpenRouter), all with the same shape:
"submit a job with a webhook URL" and "read a finished result".

- Model IDs and prices are read from the database `models` table, never hard-coded.
- Server-only: these files use API keys and must never be imported by a client component.
- Always check the official provider docs for current endpoint IDs and prices before coding.
