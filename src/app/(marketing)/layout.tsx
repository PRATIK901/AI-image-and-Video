import { Footer } from "@/components/marketing/footer";
import { Navbar } from "@/components/marketing/navbar";

// Shared layout for every public page: navbar on top, footer at the bottom.
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Lets keyboard users jump past the navbar. Visible only when focused with Tab. */}
      <a
        href="#main"
        className="sr-only rounded-lg bg-surface-elevated px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:ring-3 focus:ring-ring/60"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
