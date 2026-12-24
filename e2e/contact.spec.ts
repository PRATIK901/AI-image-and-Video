import { expect, test } from "@playwright/test";
import { contactContent } from "../config/company";
import { siteConfig } from "../config/site";
import { db, waitFor } from "./helpers/db";
import { flowBlocker } from "./helpers/env";
import { fakeState } from "./helpers/services";

// The public contact form: the message is saved (contact_messages) and emailed to the team
// through the fake Resend. Needs the fake setup (GitHub Actions), like the ad flow.

test.skip(Boolean(flowBlocker()), flowBlocker() ?? "");

test("a visitor's contact message is saved and emailed to the team", async ({ page }) => {
  const email = `e2e-contact-${Date.now()}@example.com`;
  const emailsBefore = (await fakeState()).emails;

  await page.goto(siteConfig.links.contact.href);
  await page.getByLabel("Your name").fill("Test Visitor");
  await page.getByLabel("Work email").fill(email);
  await page.getByRole("combobox", { name: "Topic" }).click();
  await page.getByRole("option", { name: contactContent.topics[0] }).click();
  await page
    .getByLabel("Message", { exact: true })
    .fill("We would like to try the agency plan for our three skincare brands.");
  await page.getByRole("button", { name: "Send message" }).click();

  await expect(page.getByRole("heading", { name: contactContent.success.title })).toBeVisible();
  const saved = await waitFor("the saved message", async () => {
    const { data } = await db()
      .from("contact_messages")
      .select("topic, status")
      .eq("email", email)
      .maybeSingle();
    return data;
  });
  expect(saved).toEqual({ topic: contactContent.topics[0], status: "new" });
  await waitFor("the team's email", async () => (await fakeState()).emails > emailsBefore, 30_000);
});
