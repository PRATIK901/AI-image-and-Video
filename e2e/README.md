# e2e/ — end-to-end tests (Playwright)

A real browser clicks through the app like a new brand would. Every outside service is **fake**:
no real AI calls, no real storage, no money spent.

| File                  | What it is                                                                                                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `landing.spec.ts`     | The home page loads (runs anywhere, also on your computer)                                                                                                                 |
| `ad-flow.spec.ts`     | Sign up with an email code → onboarding → import a product → create an ad → webhooks finish it → it is Ready in the library → credits taken once → a failed job refunds |
| `fake-services.ts`    | The fake fal (signed webhooks, sent twice), OpenRouter, R2, Resend and shop page the app talks to during the tests                                                         |
| `seed.ts`             | One invented test presenter + voice, written only to a LOCAL Supabase                                                                                                      |
| `helpers/`            | Sign-up (reads the code from the local mail catcher), database checks, the stand-in render worker, the fake server's controls                                             |
| `fixtures/`           | Tiny real media files (1-second video, voice, poster, product photo) made with FFmpeg                                                                                     |

How it works: the app runs with `E2E_FAKE_SERVICES_URL=http://127.0.0.1:4010`, so
`src/lib/fake-services.ts` sends every outside call to `fake-services.ts`. The switch only
accepts an address on the same machine and is refused on Vercel.

**Where it runs:** the full flow needs a local Supabase (Docker), so it runs on GitHub Actions
(`.github/workflows/ci.yml`) on every push. On your computer it skips itself; only the landing
test runs (`npm run build`, then `npm run test:e2e`).

Full guide: `DOCUMENTATION.md` → "Automated tests".
