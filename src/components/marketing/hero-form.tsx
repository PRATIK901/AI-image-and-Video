"use client";

import { ArrowRightIcon, LinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { heroContent } from "@config/landing";
import { siteConfig } from "@config/site";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// A real web address: http(s) + a domain with a dot (e.g. myshop.in).
const productUrl = z.url({ protocol: /^https?$/, hostname: z.regexes.domain });

/** Accepts "myshop.in/p/1" as well as "https://myshop.in/p/1". Returns null if invalid. */
function normalizeProductUrl(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const result = productUrl.safeParse(withProtocol);
  return result.success ? result.data : null;
}

// "Paste your product link" + "Generate my ad".
// For now it sends the visitor to /signup?url=… (the link is used after sign-up).
export function HeroForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { form } = heroContent;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = normalizeProductUrl(String(new FormData(event.currentTarget).get("url") ?? ""));
    if (!url) {
      setError(form.invalid);
      return;
    }
    setError(null);
    router.push(`${siteConfig.auth.signup.href}?url=${encodeURIComponent(url)}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="hero-product-url" className="sr-only">
        {form.label}
      </label>
      <div
        className={cn(
          "flex flex-col gap-2 rounded-2xl glass p-2 transition-shadow focus-within:glow-brand sm:flex-row sm:items-center",
          error && "ring-2 ring-danger/60",
        )}
      >
        <div className="relative flex-1">
          <LinkIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="hero-product-url"
            name="url"
            type="text"
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={form.placeholder}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "hero-url-error" : "hero-url-note"}
            onChange={() => error && setError(null)}
            className="h-12 border-0 bg-transparent pl-11 text-base shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
        </div>
        <Button type="submit" size="lg" className="h-12 w-full sm:w-auto">
          {form.button}
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      </div>
      {error ? (
        <p id="hero-url-error" role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      ) : (
        <p id="hero-url-note" className="mt-2 text-xs text-muted-foreground">
          {form.note}
        </p>
      )}
    </form>
  );
}
