# src/components/motion

Reusable animation helpers (built with the `motion` package, formerly Framer Motion).

- `motion-provider.tsx` — wraps the app; respects the visitor's "reduce motion" setting.
- `fade-in.tsx` — `<FadeIn>` fades + slides content in when scrolled into view.
- `stagger-children.tsx` — `<StaggerChildren>` + `<StaggerItem>` reveal items one after another (`as="ol"` / `as="li"` for lists).
- `animated-gradient.tsx` — `<AnimatedGradient>` slow violet/cyan glow background (pure CSS).
- `glow-cursor.tsx` — `<GlowCursor>` light that follows the mouse in hero sections (desktop only).

All of them respect `prefers-reduced-motion`.
