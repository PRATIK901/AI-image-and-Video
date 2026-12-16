# YourBrand — Project Documentation

A living guide to this project, written for a beginner. It is updated after every prompt.

- **What the product is and the rules we follow:** see [CLAUDE.md](CLAUDE.md) (the permanent brief).
- **This file:** what has actually been built so far, how to run it, and a log of every change.

---

## 1. Current status

| Area                                         | Status                                              |
| -------------------------------------------- | --------------------------------------------------- |
| Project brief (`CLAUDE.md`)                  | Done                                                |
| Next.js web app                              | Skeleton done (placeholder home page, folders made) |
| UI kit (shadcn/ui, Motion, lucide icons)     | Installed                                           |
| Git                                          | Initialised, first commit made                      |
| Supabase (auth, database, credits ledger)    | Not started                                         |
| AI generation (fal.ai / Prodia / OpenRouter) | Not started                                         |
| Webhooks + Cloudflare R2 storage             | Not started                                         |
| Render worker (`/worker`, FFmpeg)            | Not started (folder only)                           |
| Billing layer (provider-agnostic)            | Not started                                         |
| Deployment (Vercel + Railway)                | Not started                                         |

---

## 2. Tech versions installed

| Tool                                   | Version        | Notes                                                                                                                 |
| -------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| Node.js                                | 22.24.0        | On your computer                                                                                                      |
| Next.js                                | 16.5.2         | App Router, Turbopack, TypeScript. **Cache Components** and **Partial Prefetching** are on (new defaults in Next 16). |
| React                                  | 19.3.1         |                                                                                                                       |
| Tailwind CSS                           | 4.3.3          | v4: no `tailwind.config` file; theme lives in `src/app/globals.css`                                                   |
| shadcn/ui                              | CLI 4.24.1     | Style `base-nova`, built on **Base UI** (`@base-ui/react`), base colour neutral                                       |
| Motion (formerly Framer Motion)        | 15.0.3         | Package `motion`. Same library, new name. Import with `import { motion } from "motion/react"`                         |
| lucide-react                           | 1.93           | Icons                                                                                                                 |
| zod                                    | 4.6.7          | Input validation                                                                                                      |
| clsx + tailwind-merge                  | latest         | Used by `cn()` in `src/lib/utils.ts`                                                                                  |
| Prettier + prettier-plugin-tailwindcss | 3.10.3 / 0.8.1 | Auto-formats code and sorts Tailwind classes                                                                          |

---

## 3. Folder structure

Each folder has its own `README.md` explaining what goes in it.

```
I am rich/
├── CLAUDE.md                # Permanent project brief (product, stack, rules)
├── DOCUMENTATION.md         # This file: status, setup, env variables, change log
├── AGENTS.md                # Next.js 16 rules for AI coding agents (managed by Next.js, don't edit)
├── README.md                # Short project intro + how to run
├── components.json          # shadcn/ui settings
├── .prettierrc.json         # Prettier settings
├── .gitignore / .gitattributes
├── config/                  # Non-secret settings: plans, languages, hook styles, festival templates
├── scripts/                 # One-off developer scripts (seed data, admin tools)
├── supabase/migrations/     # SQL files that build the database (tables, RLS, credit functions)
├── worker/                  # Separate Node.js + FFmpeg render service (Railway)
├── public/                  # Static files served as-is (images, videos)
└── src/
    ├── app/
    │   ├── (marketing)/     # Public website pages (URL has no "(marketing)")
    │   ├── (auth)/          # Login / sign-up pages
    │   ├── (dashboard)/     # Logged-in app pages
    │   ├── admin/           # Admin panel at /admin
    │   ├── api/             # Server endpoints: generate, webhooks
    │   ├── layout.tsx       # Wraps every page (fonts, dark theme)
    │   ├── page.tsx         # Home page (temporary "setup works" page)
    │   └── globals.css      # Tailwind + theme colours
    ├── components/
    │   ├── ui/              # shadcn/ui components (button.tsx so far)
    │   ├── marketing/       # Website-only components
    │   └── dashboard/       # App-only components
    ├── lib/
    │   ├── utils.ts         # cn() helper for class names
    │   └── providers/       # fal.ai / Prodia / OpenRouter wrappers (server-only)
    └── server/              # Server-only code (credits, R2, billing, email…)
```

---

## 4. Setup (how to run the project)

**First time (or after pulling new code):**

```bash
npm install
```

**Start the app while developing:**

```bash
npm run dev
```

Then open **http://localhost:3000** in your browser. The page reloads by itself when you save a file. Stop the server with `Ctrl + C` in the terminal.

**Other useful commands:**

| Command                        | What it does                                               |
| ------------------------------ | ---------------------------------------------------------- |
| `npm run build`                | Makes a production build (catches errors before deploying) |
| `npm run start`                | Runs the production build locally (after `npm run build`)  |
| `npm run lint`                 | Checks code for common mistakes (ESLint)                   |
| `npm run typecheck`            | Checks TypeScript types                                    |
| `npm run format`               | Auto-formats all files with Prettier                       |
| `npm run format:check`         | Checks formatting without changing files                   |
| `npx shadcn@latest add <name>` | Adds a shadcn/ui component, e.g. `card`, `dialog`          |

**Tip (OneDrive):** this project lives inside OneDrive, which tries to sync the huge `node_modules` folder. That makes `npm install` slow (it took ~7 minutes). If it becomes annoying, move the project to a folder outside OneDrive (e.g. `C:\dev\yourbrand`) — Git (and later GitHub) will be your backup instead.

---

## 5. Environment variables

None yet. Every variable will be listed here and in `.env.example` (without real values).
Real values go in `.env.local`, which Git ignores, so it is never uploaded.

| Variable | Used for | Where to get it |
| -------- | -------- | --------------- |
| —        | —        | —               |

---

## 6. Features built

- Next.js app skeleton with a dark theme and the Geist font.
- Temporary home page showing "YourBrand — setup works".

---

## 7. How to test

1. In the project folder, run `npm run dev`.
2. Open http://localhost:3000.
3. You should see **"YourBrand — setup works"** in white, centred on a dark background.
4. Resize the browser (or open DevTools → phone view): the heading stays centred and gets smaller on phones.

---

## 8. Good to know (gotchas)

- **Route groups:** folders in brackets like `(marketing)` organise files but do not appear in the URL.
- **Folders with only a README are not pages.** A URL only exists once a folder has a `page.tsx`.
- **shadcn components and `cn`:** new shadcn versions sometimes import `cn` from a package called `cn`. We use our own `cn` in `src/lib/utils.ts` (built on clsx + tailwind-merge). After `npx shadcn add …`, make sure the new file says `import { cn } from "@/lib/utils"`.
- **`AGENTS.md` is managed by Next.js.** `next dev` re-writes it. Don't edit it by hand.
- **`npm run typecheck`** runs `next typegen` first, because Next.js 16 generates some types (like `LayoutProps`) automatically.

---

## 9. Change log (newest first)

### Prompt 2 — 2026-12-16 — Next.js app setup

- **Request:** Create the Next.js app (App Router, TypeScript, Tailwind, ESLint, `src/`, `@/*` alias); install shadcn/ui, Framer Motion, lucide-react, zod, clsx, tailwind-merge; add Prettier with the Tailwind plugin; create the folder structure with READMEs; initialise Git; home page shows "YourBrand — setup works".
- **Done:**
  - Generated a Next.js 16.5.2 app (in a temp folder, because npm package names can't contain spaces/capitals like "I am rich"), named `yourbrand`, and moved it here.
  - Set up shadcn/ui (`base-nova` style). Replaced shadcn's new `cn` package with the classic `clsx` + `tailwind-merge` helper you asked for.
  - Installed `motion` (the new official name of Framer Motion), `zod`, `clsx`, `tailwind-merge`. `lucide-react` came with shadcn.
  - Added Prettier with `prettier-plugin-tailwindcss` (sorts Tailwind classes automatically).
  - Fixed a shadcn glitch where the font variable pointed to itself, so the Geist font now applies.
  - Turned on dark mode site-wide and removed the unused starter images.
  - Created 15 folders, each with a short `README.md`.
  - Initialised Git (branch `main`) with a `.gitignore` (ignores `.env`, `.env*.local`, `node_modules`; keeps `.env.example`) and `.gitattributes` (consistent line endings). First commit `Initial Next.js setup` made on `main` (after your OK).
  - Added to `CLAUDE.md`: follow the Next.js 16 rules in `AGENTS.md`, and run format/lint/typecheck/build before calling a task done.
  - Verified: `npm run lint`, `npm run typecheck` and `npm run build` all pass; the dev server shows the home page.
- **Files:** `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `components.json`, `.prettierrc.json`, `.prettierignore`, `.gitignore`, `.gitattributes`, `AGENTS.md`, `README.md`, `CLAUDE.md`, `DOCUMENTATION.md`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `src/app/favicon.ico`, `src/lib/utils.ts`, `src/components/ui/button.tsx`, and 15 folder `README.md` files.
- **Commands:** `npm run dev` to run locally.
- **New env variables:** none

### Prompt 1 — 2026-12-16 — Project brief

- **Request:** Create `CLAUDE.md` as the permanent project brief, and a documentation file that is updated with every prompt.
- **Done:**
  - Created `CLAUDE.md` with the full brief: product, business model, plans, credit pricing and costs, AI models, tech stack, architecture rules, design, and working rules.
  - Added one extra working rule to `CLAUDE.md`: keep `DOCUMENTATION.md` updated after every prompt (so this happens automatically in future sessions too).
  - Created this `DOCUMENTATION.md`.
- **Files:** `CLAUDE.md` (new), `DOCUMENTATION.md` (new)
- **Commands:** none
- **New env variables:** none
