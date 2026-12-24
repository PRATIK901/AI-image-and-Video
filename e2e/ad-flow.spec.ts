import { expect, test, type Page } from "@playwright/test";
import { adHref, appHref, createAdHref } from "../config/app";
import { creditCosts, freeTrial } from "../config/pricing";
import { signUpAndOnboard, testEmail } from "./helpers/account";
import { balanceOf, db, jobsOf, ledgerOfJobs, waitFor, workspaceOf } from "./helpers/db";
import { flowBlocker } from "./helpers/env";
import { FAKE_PRODUCT, failNextFalJob, fakeState } from "./helpers/services";
import { renderAd } from "./helpers/worker";

// The whole journey of a new brand, with every AI provider, the storage and the shop page
// FAKED (e2e/fake-services.ts) and a fresh local Supabase. Runs on GitHub Actions
// (.github/workflows/ci.yml); skipped anywhere the fake setup isn't there.

test.skip(Boolean(flowBlocker()), flowBlocker() ?? "");
test.describe.configure({ mode: "serial" });

const email = testEmail("flow");
let page: Page;
let workspaceId = "";
let productId = "";
const standardPrice = creditCosts.standardAd.credits;

test.beforeAll(async ({ browser }) => {
  page = await (await browser.newContext()).newPage();
});

/** An ad's card in the library (inside the page's main area: page transitions keep a copy). */
const libraryCard = (adId: string) =>
  page
    .locator("#main")
    .getByRole("article")
    .filter({ has: page.locator(`a[href="${adHref(adId)}"]`) });

/** Walks the create-ad wizard for the product and presses Generate. Returns the ad's id. */
async function createAd(): Promise<{ adId: string; price: number }> {
  await page.goto(createAdHref({ product: productId }));
  // the bottom bar's button is named after the next step (the step list has the same names)
  const next = (step: string) =>
    page.getByRole("button", { name: step, exact: true }).last().click();

  await next("Script");
  await page.getByRole("button", { name: /^Write (new )?scripts$/ }).click();
  await expect(page.getByRole("heading", { name: "Your script" })).toBeVisible();
  await next("Presenter");
  await page.getByRole("button", { name: "Choose Test Presenter" }).first().click();
  await next("Voice & language");
  // the radio itself is visually hidden: click its label
  await page
    .getByRole("radio", { name: /Test Voice/ })
    .locator("xpath=..")
    .click();
  await expect(page.getByRole("radio", { name: /Test Voice/ })).toBeChecked();
  await next("Style");
  await next("Formats");
  await next("Review");

  const generate = page.getByRole("button", { name: /^Generate · [\d,]+ credits$/ });
  const price = Number(/([\d,]+) credits/.exec(await generate.innerText())![1].replace(/,/g, ""));
  await generate.click();
  await page.waitForURL(/\/app\/ads\/[0-9a-f-]{36}$/);
  return { adId: new URL(page.url()).pathname.split("/").pop()!, price };
}

test("sign up with an email code and finish onboarding", async () => {
  await signUpAndOnboard(page, email);
  workspaceId = await workspaceOf(email);
  expect(await balanceOf(workspaceId)).toBe(freeTrial.credits);
  await expect(
    page.getByRole("link", { name: new RegExp(`^${freeTrial.credits} credits`) }).first(),
  ).toBeVisible();
});

test("import a product from a shop page", async () => {
  await page.goto(appHref("products"));
  await page.getByRole("button", { name: "Add product" }).first().click();
  await page.getByLabel("Product link").fill(FAKE_PRODUCT.url);
  await page.getByRole("button", { name: "Import product" }).click();
  await page.waitForURL(/\/app\/products\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  productId = new URL(page.url()).pathname.split("/").pop()!;
  await expect(page.getByRole("heading", { name: FAKE_PRODUCT.name })).toBeVisible();

  // the photo from the shop page was copied into storage
  const { count } = await db()
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);
  expect(count).toBeGreaterThan(0);
});

test("create an ad: webhooks finish it, it shows in the library, credits are taken once", async () => {
  const before = await balanceOf(workspaceId);
  const { adId, price } = await createAd();
  // a free trial makes a Standard ad with one hook
  expect(price).toBe(standardPrice);
  expect(await balanceOf(workspaceId)).toBe(before - price); // held up front

  // every AI step finishes by (signed, repeated) webhooks; then the "worker" renders it
  await renderAd(adId);
  const jobs = await jobsOf(adId);
  expect(jobs.length).toBeGreaterThan(0);
  expect(jobs.filter((job) => job.status !== "succeeded")).toEqual([]);

  // fal sent each webhook twice; the app accepted both (200) and finished each job once
  const falJobs = jobs.filter((job) => job.provider === "fal");
  expect(falJobs.length).toBeGreaterThan(0);
  await waitFor(
    "both copies of every webhook",
    async () => {
      const { webhooks } = await fakeState();
      return falJobs.every(
        (job) =>
          webhooks.filter(
            (hook) => hook.requestId === job.provider_request_id && hook.status === 200,
          ).length >= 2,
      );
    },
    30_000,
  );
  const ledger = await ledgerOfJobs(jobs.map((job) => job.id));
  expect(ledger.filter((row) => row.type === "refund")).toEqual([]);
  for (const job of jobs.filter((job) => job.credits_reserved > 0)) {
    expect(ledger.filter((row) => row.job_id === job.id && row.type === "commit")).toHaveLength(1);
  }
  expect(jobs.reduce((sum, job) => sum + job.credits_reserved, 0)).toBe(price);
  expect(await balanceOf(workspaceId)).toBe(before - price);

  // the ad is Ready in the library
  await page.goto(appHref("ads"));
  const card = libraryCard(adId);
  await expect(card.getByText("Ready", { exact: true })).toBeVisible({ timeout: 30_000 });
});

test("a failed job gives its credits back", async () => {
  const before = await balanceOf(workspaceId);
  await failNextFalJob("kling-video/v3/standard/image-to-video"); // the first B-roll clip fails
  const { adId, price } = await createAd();

  const failed = await waitFor("the failed B-roll job", async () => {
    const jobs = await jobsOf(adId);
    return jobs.find((job) => job.status === "failed");
  });
  await waitFor("the ad to need a retry", async () => {
    const { data } = await db().from("ad_variants").select("status").eq("project_id", adId);
    return data?.some((variant) => variant.status === "failed");
  });

  // exactly that job's credits came back, once; the others were spent
  const ledger = await ledgerOfJobs([failed.id]);
  expect(ledger.filter((row) => row.type === "refund")).toEqual([
    { job_id: failed.id, type: "refund", amount: failed.credits_reserved },
  ]);
  await waitFor("every other job to end", async () => {
    const jobs = await jobsOf(adId);
    return jobs.every((job) => job.status === "succeeded" || job.status === "failed");
  });
  const jobs = await jobsOf(adId);
  const refunded = jobs
    .filter((job) => job.status === "failed")
    .reduce((sum, job) => sum + job.credits_reserved, 0);
  expect(refunded).toBeGreaterThan(0);
  expect(await balanceOf(workspaceId)).toBe(before - price + refunded);

  await page.goto(appHref("ads"));
  const card = libraryCard(adId);
  await expect(card.getByText("Needs retry", { exact: true })).toBeVisible({ timeout: 30_000 });
});
