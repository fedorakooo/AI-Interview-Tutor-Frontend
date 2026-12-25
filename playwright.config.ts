import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT ?? "3000";
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      // E2E_CHANNEL=chrome takes the installed browser instead of the downloaded one.
      use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${port}`,
    env: {
      NEXT_PUBLIC_API_BASE_URL: baseURL,
      NEXT_PUBLIC_WS_BASE_URL: baseURL.replace("http", "ws"),
      NEXT_PUBLIC_APP_URL: baseURL,
    },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
