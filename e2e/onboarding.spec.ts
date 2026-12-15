import { test, expect } from "@playwright/test";

test.describe("onboarding", () => {
  test("redirects unauthenticated users to login", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/login/);
  });

  test("onboarding page is behind auth guard", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page.getByLabel("Username")).toBeVisible();
  });
});
