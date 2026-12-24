import { expect, test } from "@playwright/test";
import { accountDataContent, accountExportHref } from "../config/account";
import { appHref } from "../config/app";
import { siteConfig } from "../config/site";
import { signUpAndOnboard, testEmail } from "./helpers/account";
import { db } from "./helpers/db";
import { flowBlocker } from "./helpers/env";

// "Your data" in Settings: a new account downloads its data, then deletes itself. Needs the fake
// setup and a local Supabase (GitHub Actions), like the ad flow.

test.skip(Boolean(flowBlocker()), flowBlocker() ?? "");

test("a person downloads their data, then deletes their account", async ({ page }) => {
  const email = testEmail("delete");
  await signUpAndOnboard(page, email);
  const { data: profile } = await db().from("profiles").select("id").eq("email", email).single();
  expect(profile).not.toBeNull();
  const { data: member } = await db()
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", profile!.id)
    .single();

  // the ZIP comes with this browser's session
  const download = await page.request.get(accountExportHref);
  expect(download.status()).toBe(200);
  expect(download.headers()["content-type"]).toBe("application/zip");
  const zip = await download.body();
  expect(zip.subarray(0, 2).toString("latin1")).toBe("PK");
  expect(zip.includes(Buffer.from("account.json"))).toBe(true);
  expect(zip.includes(Buffer.from(email))).toBe(true);

  await page.goto(appHref("settings"));
  await page.getByRole("button", { name: accountDataContent.delete.label }).click();
  const dialog = page.getByRole("dialog", { name: accountDataContent.delete.title });
  const confirm = dialog.getByRole("button", { name: accountDataContent.delete.button });
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel(accountDataContent.delete.confirmLabel).fill(email.toUpperCase());
  await confirm.click();

  await page.waitForURL(`**${siteConfig.auth.deleted.href}`);
  await expect(page.getByRole("heading", { name: accountDataContent.deleted.title })).toBeVisible();

  // gone from the database, and the app needs a new sign-in
  const { data: after } = await db().from("profiles").select("id").eq("id", profile!.id);
  expect(after).toEqual([]);
  const { data: workspaces } = await db()
    .from("workspaces")
    .select("id")
    .eq("id", member!.workspace_id);
  expect(workspaces).toEqual([]);
  await page.goto(appHref("settings"));
  await expect(page).toHaveURL(/\/login/);
});
