import { Suspense, ViewTransition } from "react";

// Page transitions, with React's <ViewTransition> (the browser animates between pictures of the
// old and the new page, so it costs no JavaScript). The movements are in globals.css, part 5.
// Nothing moves for people who asked for less motion, or in browsers without View Transitions;
// the browser's own Back / Forward buttons switch at once (React skips those on purpose).

/** Pass to a <Link>: the page slides in from the right (deeper) or from the left (back). */
export const goDeeper = ["nav-forward"];
export const goBack = ["nav-back"];

const move = { "nav-forward": "page-forward", "nav-back": "page-back", default: "page" };

/**
 * A page that fades (or slides, see goDeeper / goBack) in when you open it. Goes inside the
 * page itself or in a template.tsx, never in a layout: layouts stay, so they never "enter".
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={move} exit={move} default="none">
      {children}
    </ViewTransition>
  );
}

/** <Suspense> whose skeleton melts into the real content instead of blinking away. */
export function Reveal({
  fallback,
  children,
}: {
  fallback: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <ViewTransition exit="reveal" default="none">
          {fallback}
        </ViewTransition>
      }
    >
      <ViewTransition enter="reveal" default="none">
        {children}
      </ViewTransition>
    </Suspense>
  );
}
