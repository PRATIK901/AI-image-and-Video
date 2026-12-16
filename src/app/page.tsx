import { siteConfig } from "@config/site";

// Temporary home page that proves the setup works.
// The real landing page will live in src/app/(marketing).
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <h1 className="text-center text-3xl font-bold sm:text-5xl">
        {siteConfig.name} — setup works
      </h1>
    </main>
  );
}
