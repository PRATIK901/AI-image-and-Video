import { expect, test } from "@playwright/test";
import { siteConfig } from "../config/site";

// Runs anywhere (no services needed): the public home page.
test("landing page loads", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(new RegExp(siteConfig.name));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // the sign-up button (opens sign-up) and the hero's "paste a product link" box
  const signup = siteConfig.auth.signup.label;
  await expect(
    page
      .getByRole("button", { name: signup })
      .or(page.getByRole("link", { name: signup }))
      .first(),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Product link" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: siteConfig.links.pricing.label }).first(),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
