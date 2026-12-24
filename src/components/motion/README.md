# src/components/motion

Reusable animation helpers (built with the `motion` package, formerly Framer Motion).

- `motion-provider.tsx` — wraps the app; respects the visitor's "reduce motion" setting. Uses `LazyMotion` (`strict`): the animation code (`motion-features.ts`, `domAnimation`) downloads after the page shows, so **write animated elements as `<m.div>` (`import { m } from "motion/react"`, or `motion/react-m` in server components), never `<motion.div>`** (that throws in development). Layout / drag animations would need `domMax`.
- `fade-in.tsx` — `<FadeIn>` fades + slides content in when scrolled into view.
- `stagger-children.tsx` — `<StaggerChildren>` + `<StaggerItem>` reveal items one after another (`as="ol"` / `as="li"` for lists).
- `animated-gradient.tsx` — `<AnimatedGradient>` slow violet/cyan glow background (pure CSS, `glow-blob` gradients: no blur filters or masks, which are slow to draw on phones).
- `glow-cursor.tsx` — `<GlowCursor>` light that follows the mouse in hero sections (desktop only).
- `page-transition.tsx` — `<PageTransition>` (pages fade / slide in; inside `PageContainer` and the group templates), `<Reveal>` (`<Suspense>` whose content fades in), `goDeeper` / `goBack` for `<Link transitionTypes>`. CSS: section 5 of `globals.css`.
- `animated-number.tsx` — `<AnimatedNumber value>` counts to a new value; screen readers get the final number.

All of them respect `prefers-reduced-motion`.

Above the fold (the hero), use the CSS `animate-rise` class (`globals.css`) instead of `<FadeIn>`: it runs before any JavaScript has loaded. Never fade in the page's main heading: it must show at once (Lighthouse "largest contentful paint").
