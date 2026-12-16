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
| Design system (colours, fonts, components)   | Done — review at `/design`                          |
| Git                                          | Initialised, commits on `main`                      |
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
| shadcn/ui                              | CLI 4.24.1     | Style `base-nova`, built on **Base UI** (`@base-ui/react`), restyled with our tokens                                  |
| sonner                                 | 2.0.8          | Toast notifications (shadcn's recommended toast)                                                                      |
| Fonts                                  | Google Fonts   | Space Grotesk (headings) + Inter (body), self-hosted by `next/font`                                                   |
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
├── .env.example             # List of env variable names (no real values)
├── config/
│   └── site.ts              # Brand name, tagline, support email, socials, currency logic
├── scripts/
│   └── ui-add.mjs           # npm run ui:add -- <name>: add shadcn component + fix imports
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
    │   ├── design/          # Hidden /design page showing the whole design system
    │   ├── layout.tsx       # Wraps every page (fonts, dark theme, tooltips, toasts, motion)
    │   ├── page.tsx         # Home page (temporary "setup works" page)
    │   └── globals.css      # Design tokens: colours, fonts, gradient, glass, glow
    ├── components/
    │   ├── ui/              # 17 restyled shadcn/ui components
    │   ├── motion/          # FadeIn, StaggerChildren, AnimatedGradient, GlowCursor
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

| Command                    | What it does                                               |
| -------------------------- | ---------------------------------------------------------- |
| `npm run build`            | Makes a production build (catches errors before deploying) |
| `npm run start`            | Runs the production build locally (after `npm run build`)  |
| `npm run lint`             | Checks code for common mistakes (ESLint)                   |
| `npm run typecheck`        | Checks TypeScript types                                    |
| `npm run format`           | Auto-formats all files with Prettier                       |
| `npm run format:check`     | Checks formatting without changing files                   |
| `npm run ui:add -- <name>` | Adds a shadcn/ui component and fixes its imports           |

**Tip (OneDrive):** this project lives inside OneDrive, which tries to sync the huge `node_modules` folder. That makes `npm install` slow (it took ~7 minutes). If it becomes annoying, move the project to a folder outside OneDrive (e.g. `C:\dev\yourbrand`) — Git (and later GitHub) will be your backup instead.

---

## 5. Environment variables

Every variable is listed here and in `.env.example` (without real values).
Real values go in `.env.local`, which Git ignores, so it is never uploaded.
To start: copy `.env.example` to `.env.local`.

| Variable               | Used for                                               | Where to get it                                                              |
| ---------------------- | ------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | Public site address (social previews, links in emails) | Optional locally (defaults to `http://localhost:3000`). Set on Vercel later. |

---

## 6. Features built

- Next.js app skeleton, dark-only theme.
- Temporary home page showing "YourBrand — setup works" (brand name read from `config/site.ts`).
- Design system: colours, fonts, 17 components, 4 motion helpers.
- Hidden review page at `/design`.

### Design system cheat sheet

**Brand details:** `import { siteConfig } from "@config/site"` → `siteConfig.name`, `.tagline`, `.supportEmail`, `.social`.
Currency: `currencyForCountry("IN")` → `"INR"`, any other country → `"USD"`, unknown → `"INR"`. Prices: `formatPrice(1999, "INR")` → `₹1,999`, `formatPrice(29, "USD")` → `$29`.

**Colours** (use these Tailwind classes, never raw hex codes):

| Token                      | Value                             | Example classes                                |
| -------------------------- | --------------------------------- | ---------------------------------------------- |
| background                 | `#07070A`                         | `bg-background`                                |
| surface                    | `#0E0E13`                         | `bg-surface` (cards, panels)                   |
| surface-elevated           | `#16161D`                         | `bg-surface-elevated` (dialogs, menus)         |
| border / strong            | white 8% / 14%                    | `border-border`, `border-border-strong`        |
| foreground                 | `#F4F4F6`                         | `text-foreground`                              |
| muted-foreground           | `#8B8B98`                         | `text-muted-foreground`                        |
| brand-violet               | `#9B6BFF`                         | `text-brand-violet`, `bg-brand-violet/15`      |
| brand-cyan                 | `#22D3EE`                         | `text-brand-cyan`                              |
| success / warning / danger | `#22C55E` / `#F59E0B` / `#F43F5E` | `text-success`, `bg-warning/10`, `text-danger` |

**Special classes:** `bg-brand-gradient` (violet→cyan background), `text-brand-gradient` (gradient text), `glass` (frosted panel), `glow-brand` (violet glow).

**Fonts:** headings (`h1`–`h4`) use Space Grotesk automatically; body uses Inter. Use `font-heading` to apply the heading font elsewhere.

**Components** (`src/components/ui`): Button, Card, Badge, Input, Textarea, Select, Tabs, Dialog, Tooltip, Toast (`sonner`), Skeleton, Avatar, Progress, Switch, Slider, DropdownMenu.

- Button variants: `default` (primary gradient + glow on hover), `glow`, `secondary`, `outline`, `ghost`, `destructive`, `link`. Sizes: `xs`, `sm`, `default` (40px), `lg`, `icon`…
- Badge variants: `fast`, `hd`, `premium`, `new` (+ `default`, `secondary`, `outline`, `destructive`).
- Show a toast: `import { toast } from "sonner"; toast.success("Ad ready!")`.
- To make a Button act as a link (Base UI): `<Button nativeButton={false} render={<Link href="/pricing" />}>Pricing</Button>`.

**Motion** (`src/components/motion`): `<FadeIn>`, `<StaggerChildren>` + `<StaggerItem>`, `<AnimatedGradient />`, `<GlowCursor />`. Hero sections need `className="relative isolate overflow-hidden"`. All respect the visitor's "reduce motion" setting; the glow cursor only runs on devices with a mouse.

---

## 7. How to test

**A. See the site while developing (use this most of the time)**

1. Open a terminal in the project folder (VS Code: `Terminal → New Terminal`).
2. Run `npm run dev` and wait for `✓ Ready`.
3. Open http://localhost:3000.
4. You should see **"YourBrand — setup works"** in white, centred on a dark background.
5. Phone view: press `F12`, click the phone/tablet icon (or `Ctrl + Shift + M`), pick e.g. "iPhone 12 Pro". The heading stays centred and gets smaller.
6. Stop the server with `Ctrl + C` in the terminal.

**Design system review page**

1. With `npm run dev` running, open http://localhost:3000/design.
2. Check: hero with moving violet/cyan glow; move your mouse over it and a soft light follows the cursor.
3. Scroll through: colours, typography, buttons (hover the gradient button: it glows), badges, glass cards, form controls, tabs.
4. Click **Open dialog**, **Ad actions** (menu), hover the **ⓘ** icon (tooltip), click **Success toast** / **Error toast** (message pops up at the bottom).
5. Scroll to **Motion**: the line and three cards fade in one after another.
6. Phone view (`F12` → `Ctrl + Shift + M`): everything stacks into one column, buttons are full-width in the hero.
7. Reduced motion test: DevTools → `Ctrl + Shift + P` → type "reduced motion" → "Emulate CSS prefers-reduced-motion: reduce" → reload. The glow blobs stop moving and the cursor glow is off.

**B. Check the production build (what Vercel will run)**

1. Stop `npm run dev` if it is running.
2. Run `npm run build`. It must end with a route table (`┌ ○ /` … `└ ○ /design`) and no red errors.
3. Run `npm run start` and open http://localhost:3000. This is the fast, optimised version.
4. Stop with `Ctrl + C`.

**C. Code health checks** (all should finish with no errors)

```bash
npm run lint
npm run typecheck
npm run format:check
```

**If something goes wrong**

- "Port 3000 is in use": another server is still running. Close that terminal, or use the URL Next.js prints (e.g. http://localhost:3001).
- Page is blank or shows an error overlay: read the red message in the terminal and the browser, and paste it to Claude.

---

## 8. Good to know (gotchas)

- **Route groups:** folders in brackets like `(marketing)` organise files but do not appear in the URL.
- **Folders with only a README are not pages.** A URL only exists once a folder has a `page.tsx`.
- **shadcn components and `cn`:** new shadcn versions import `cn` from a package called `cn`, and the toast adds `next-themes`. We use our own `cn` in `src/lib/utils.ts` (clsx + tailwind-merge) and no theme switcher. Always add components with `npm run ui:add -- <name>`, which fixes the import for you.
- **shadcn "accent" ≠ brand accent.** In shadcn, `accent` means the grey hover highlight in menus. Our electric colours are `brand-violet`, `brand-cyan` and `bg-brand-gradient`.
- **Imports:** `@/…` points to `src/…`; `@config/…` points to `config/…`.
- **`/design` is hidden, not secret.** It is not linked and asks Google not to index it, but anyone who types the URL can see it. It contains no private data.
- **`AGENTS.md` is managed by Next.js.** `next dev` re-writes it. Don't edit it by hand.
- **`npm run typecheck`** runs `next typegen` first, because Next.js 16 generates some types (like `LayoutProps`) automatically.

---

## 9. Change log (newest first)

### Prompt 3 — 2026-12-16 — Design system

- **Request:** Build the design system: `config/site.ts`, theme colours, fonts, 17 restyled components, motion helpers, hidden `/design` review page.
- **Done:**
  - `config/site.ts` with brand name, tagline, support email, social links (placeholders marked TODO), `currencyForCountry()` and `formatPrice()`. Layout title/description and the home page now read from it. Added the `@config/*` import alias.
  - Theme in `globals.css`: near-black background, surface + elevated surface, borders, muted text, violet→cyan brand gradient, success/warning/danger, as CSS variables and Tailwind tokens. Added `bg-brand-gradient`, `text-brand-gradient`, `glass`, `glow-brand` classes. Dark only.
  - Fonts: Space Grotesk (headings) and Inter (body) via `next/font` (Clash Display isn't on Google Fonts, so Space Grotesk was used).
  - Added and restyled 16 shadcn components plus the existing Button: gradient/glow buttons, glass cards, tier badges (`fast`, `hd`, `premium`, `new`), 40px touch-friendly inputs, gradient progress/switch/slider, dark tooltips, toasts. Slider got a `thumbLabel` prop for screen readers.
  - Motion helpers: `MotionProvider` (respects reduced motion app-wide), `FadeIn`, `StaggerChildren`/`StaggerItem`, `AnimatedGradient` (pure CSS), `GlowCursor` (mouse only, off for reduced motion).
  - Hidden `/design` page (`noindex`) showing every colour, font, component and animation.
  - `npm run ui:add` script; removed the `cn` and `next-themes` packages shadcn tried to add.
  - Created `.env.example` with `NEXT_PUBLIC_SITE_URL`.
  - Added design-system rules to `CLAUDE.md`.
  - Verified: lint, typecheck, build pass; checked `/design` in a headless browser at desktop and 390px phone width; confirmed page loads JavaScript, toasts appear and scroll animations play.
- **Files:** `config/site.ts`, `config/README.md`, `tsconfig.json`, `package.json`, `package-lock.json`, `.env.example`, `scripts/ui-add.mjs`, `CLAUDE.md`, `DOCUMENTATION.md`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/design/*` (new), `src/components/motion/*` (new), `src/components/ui/*` (17 components + README).
- **Commands:** `npm install` (if you pull this on another computer), then `npm run dev`.
- **New env variables:** `NEXT_PUBLIC_SITE_URL` (optional locally)

### Question — 2026-12-16 — How to check the website

- **Request:** How to check the website that was built.
- **Done:** Expanded section 7 "How to test" with: dev server steps, phone view, production build check (`npm run build` + `npm run start`), code health checks, and common problems.
- **Files:** `DOCUMENTATION.md`
- **Commands:** none new
- **New env variables:** none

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
