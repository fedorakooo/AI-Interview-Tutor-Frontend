import { defineConfig, devices } from "@playwright/test";

/** Whole scenarios on a running installation with a live model. The README lists the variables. */
export default defineConfig({
  testDir: "./e2e-stack",
  outputDir: "./test-results/stack",
  forbidOnly: !!process.env.CI,
  // The scenarios share the request limit of the sign-in routes.
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 90 * 60_000,
  expect: { timeout: 30_000 },
  use: {
    baseURL: process.env.STACK_UI_URL,
    locale: "en-US",
    actionTimeout: 30_000,
    navigationTimeout: 60_000,
    // A trace would keep the passwords and the tokens of the run.
    trace: "off",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL },
    },
  ],
});
