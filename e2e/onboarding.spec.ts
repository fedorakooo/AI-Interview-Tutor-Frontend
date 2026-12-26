import { test, expect } from "@playwright/test";

test.describe("onboarding", () => {
  test("redirects unauthenticated users to login", async ({ page }) => {
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByLabel("Username")).toBeVisible();
  });

  test("keeps a signed-in user on onboarding after reload", async ({ page }) => {
    await page.route("**/api/v1/user/me/", (route) =>
      route.fulfill({ json: { id: "1", username: "candidate", first_name: "Test", second_name: "User" } }),
    );
    await page.route("**/api/v1/user/me/cv/status", (route) =>
      route.fulfill({ status: 404, json: { detail: "No CV" } }),
    );
    await page.route("**/api/auth/login", (route) =>
      route.fulfill({
        headers: { "Set-Cookie": "ait_refresh=test-session; HttpOnly; Path=/" },
        json: { access_token: "test-token", auth_type: "BEARER" },
      }),
    );
    await page.goto("/onboarding");
    await page.getByLabel("Username").fill("candidate");
    await page.getByLabel("Password").fill("test-password");
    await page.getByRole("button", { name: /sign in/i }).click();
    const heading = page.getByRole("heading", { name: "Onboarding", exact: true });
    await expect(heading).toBeVisible({ timeout: 15000 });
    await page.reload();
    await expect(heading).toBeVisible();
    await expect(page).toHaveURL(/\/onboarding$/);
  });
});
