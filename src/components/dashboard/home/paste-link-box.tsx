"use client";

import { ArrowRightIcon, LinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { appHref } from "@config/app";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { normalizeProductUrl } from "@/lib/product-url";
import { cn } from "@/lib/utils";

/** "Paste a product link" → Create ad page with the link filled in. */
export function PasteLinkBox({ initialUrl = "" }: { initialUrl?: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const url = normalizeProductUrl(String(new FormData(event.currentTarget).get("url") ?? ""));
    if (!url) {
      setError("Please paste a valid product link, e.g. yourstore.in/product");
      return;
    }
    setError(null);
    router.push(`${appHref("create")}?url=${encodeURIComponent(url)}`);
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="paste-product-url" className="mb-2 block text-sm font-medium">
        Make an ad from a product link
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
            id="paste-product-url"
            name="url"
            type="url"
            inputMode="url"
            defaultValue={initialUrl}
            placeholder="Paste your product link — yourstore.in/serum"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "paste-product-url-error" : undefined}
            className="h-12 border-0 bg-transparent pl-11 text-base shadow-none focus-visible:ring-0"
          />
        </div>
        <Button type="submit" size="lg">
          Create ad
          <ArrowRightIcon aria-hidden />
        </Button>
      </div>
      {error && (
        <p id="paste-product-url-error" role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </form>
  );
}
