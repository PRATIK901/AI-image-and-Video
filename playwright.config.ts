import { defineConfig, devices } from "@playwright/test";

// End-to-end tests (e2e/). `npm run test:e2e` starts the fake services and the BUILT app
// (`npm run build` first). The full ad flow needs a local Supabase + the E2E_* settings: it
// runs on GitHub Actions (.github/workflows/ci.yml) and is skipped elsewhere. See
// DOCUMENTATION.md "Automated tests".

const ci = Boolean(process.env.CI);
const appUrl = process.env.E2E_APP_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "e2e",
  // one browser at a time: the flow's steps build on each other and share one database
  workers: 1,
  fullyParallel: false,
  forbidOnly: ci,
  retries: 0,
  timeout: 4 * 60_000,
  expect: { timeout: 15_000 },
  reporter: ci
    ? [["github"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: appUrl,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  // E2E_BROWSER_CHANNEL=msedge uses the Edge already on a Windows computer (no download)
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.E2E_BROWSER_CHANNEL || undefined },
    },
  ],
  webServer: [
    {
      command: "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/fake-services.ts",
      url: "http://127.0.0.1:4010/__control/health",
      reuseExistingServer: !ci,
    },
    {
      command: "npm run start",
      url: appUrl,
      reuseExistingServer: !ci,
      // on GitHub, the app's own log is shown with the test results (helps to see why)
      stdout: ci ? "pipe" : "ignore",
      timeout: 2 * 60_000,
    },
  ],
});
