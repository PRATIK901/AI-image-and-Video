# src/lib

Shared helpers and service clients.

| File                    | Where it can run                                  | Purpose                                                                                                      |
| ----------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `utils.ts`              | anywhere                                          | `cn()` class-name helper                                                                                     |
| `use-can-hover.ts`      | browser (client components)                       | `useCanHover()`: mouse device vs touch device                                                                |
| `visitor-currency.ts`   | server                                            | `getVisitorCurrency()`: INR/USD from Vercel's `x-vercel-ip-country` header                                   |
| `validation/contact.ts` | both                                              | zod rules for the contact form (`contactSchema`), shared with the future email Server Action                 |
| `seo.ts`                | both                                              | `pageMetadata()` for every page + JSON-LD builders (Organization, SoftwareApplication, FAQPage, BlogPosting) |
| `og-image.tsx`          | server                                            | `renderOgImage()`: the branded share image (next/og)                                                         |
| `brand-mark.tsx`        | both                                              | Brand colours + logo tile for generated images (icons, share images)                                         |
| `env.ts`                | anywhere (`publicEnv`), server only (`serverEnv`) | Checked environment variables                                                                                |
| `supabase/client.ts`    | browser                                           | Supabase client for client components                                                                        |
| `supabase/server.ts`    | server                                            | Supabase client acting as the logged-in user                                                                 |
| `supabase/admin.ts`     | server                                            | Supabase client that bypasses RLS (webhooks, admin)                                                          |
| `r2.ts`                 | server                                            | Cloudflare R2 file storage                                                                                   |
| `redis.ts`              | server                                            | Upstash Redis rate limits                                                                                    |
| `email.ts`              | server                                            | Resend email                                                                                                 |
| `providers/`            | server                                            | fal.ai, Prodia, OpenRouter                                                                                   |

Files that start with `import "server-only";` hold secrets. If a client component ("use client")
imports one by mistake, the build fails on purpose, so secrets can never reach the browser.

Business logic (credits, jobs, billing) goes in `src/server`, which uses these clients.
