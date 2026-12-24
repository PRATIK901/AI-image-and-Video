import { expect, type Page } from "@playwright/test";
import { onboardingContent } from "../../config/onboarding";
import { consentContent } from "../../config/analytics";
import { signInCode } from "./mail";

/** A new, unique test address (example.com never receives mail; the local Supabase keeps it). */
export const testEmail = (name: string) => `e2e-${name}-${Date.now()}@example.com`;

/** Signs up with an email code (read from the local mail catcher) and finishes onboarding. */
export async function signUpAndOnboard(page: Page, email: string) {
  await page.goto("/signup");
  // the cookie banner shows only when a PostHog key is set (not in CI)
  const banner = page.getByRole("button", { name: consentContent.reject });
  if (await banner.isVisible()) await banner.click();

  const since = new Date(Date.now() - 5_000);
  // while the page streams in, the form can briefly exist twice (even right after it looked
  // single): wait for the final one, and try again if a second copy appears while typing
  const emailField = page.locator("#auth-email");
  await expect(async () => {
    await expect(emailField).toHaveCount(1, { timeout: 2_000 });
    await emailField.fill(email, { timeout: 2_000 });
    await expect(emailField).toHaveCount(1, { timeout: 500 });
    await expect(emailField).toHaveValue(email, { timeout: 1_000 });
  }).toPass({ timeout: 30_000 });
  await page.getByRole("button", { name: "Email me a code" }).click();
  const code = await signInCode(email, since);
  const codeField = page.locator("#auth-code");
  await expect(codeField).toHaveCount(1);
  await codeField.fill(code); // sends itself at 6 digits
  await page.waitForURL("**/onboarding**");

  // 1. About you
  await page.locator("#onboarding-fullName").fill("Test Person");
  await page.locator("#onboarding-brandName").fill("E2E Test Brand");
  await page.getByRole("radio", { name: /Brand owner/ }).check();
  await page.getByRole("button", { name: onboardingContent.next }).click();
  // 2. Your market
  await page.locator("#onboarding-country").selectOption("IN");
  await page.getByRole("radio", { name: /Beauty & skincare/ }).check();
  await page.getByRole("button", { name: onboardingContent.next }).click();
  // 3. Before you start: both declarations
  await page.locator("#onboarding-acceptAiContent").check();
  await page.locator("#onboarding-acceptAcceptableUse").check();
  await page.getByRole("button", { name: onboardingContent.finish }).click();

  const ready = page.getByRole("link", { name: onboardingContent.continue });
  const inApp = () => /^\/app(\/|$)/.test(new URL(page.url()).pathname);
  // the server opens the dashboard, or shows a "ready" note with a link to it
  await expect
    .poll(async () => inApp() || (await ready.isVisible()), { timeout: 30_000 })
    .toBe(true);
  if (!inApp()) await ready.click();
  await page.waitForURL(/\/app(\/|\?|$)/);
}
