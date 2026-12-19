# src/emails

Email templates (React Email, package `react-email`), dark like the app. Sent only through
`queueEmail()` (`src/server/email-queue.ts`); when each one fires: `src/server/notifications.ts`.

- `layout.tsx` — the frame: brand mark, card, footer (why you got it, Email settings, Unsubscribe
  for emails people can switch off, company details).
- `parts.tsx` — Title, Paragraph, CtaButton, Stats, Note, number / date formats.
- `theme.ts` — email colours (copies of the `globals.css` tokens: email apps can't read CSS
  variables) and inline styles.
- `welcome.tsx`, `ad-ready.tsx`, `ad-failed.tsx`, `low-credits.tsx`, `plan-activated.tsx`,
  `monthly-summary.tsx` — the six emails.
- `index.tsx` — the registry: props schema (zod; props are stored as JSON in `email_outbox`),
  category (`account` = always sent), subject, component; `buildEmail()`.
- `samples.ts` — sample props (admin preview `/admin/emails` and `emails.test.ts`).

A new email: its file, an entry in `index.tsx`, a sample in `samples.ts`, then a function in
`notifications.ts` that calls `queueEmail()` with a unique key.
