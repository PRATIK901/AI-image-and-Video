# src/server

Server-only code: Supabase admin client, credit ledger calls (Postgres functions), job
creation, R2 uploads, moderation, rate limits (Upstash), email (Resend), and the
provider-agnostic billing layer.

Never import anything from here into a client component (`"use client"`).

- `account.ts` — current user (`getCurrentUser`), profile, workspace + credit balance,
  `requireOnboardedUser()` for signed-in pages, `afterSignInPath()`.
