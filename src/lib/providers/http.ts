import "server-only";

import { throughFakeServices } from "../fake-services.ts";
import { ProviderError } from "./types.ts";

/**
 * fetch() for provider APIs: throws a ProviderError with the provider's own error text when
 * the call fails, so callers only handle the happy path.
 */
export async function providerFetch(
  provider: ProviderError["provider"],
  url: string,
  init: RequestInit,
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(throughFakeServices(url), init);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new ProviderError(provider, `could not reach the API (${reason})`);
  }
  if (response.ok) return response;
  const body = (await response.text().catch(() => "")).slice(0, 500);
  throw new ProviderError(
    provider,
    `HTTP ${response.status}: ${body || response.statusText}`,
    response.status,
  );
}
