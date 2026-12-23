import { expect, test } from "./support/test";

test.describe("auth flow", () => {
  test("login page renders sign in form", async ({ page, backend }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(backend.requests).toEqual([]);
  });

  test("a protected page comes back with its query after the login", async ({ page, backend }) => {
    await page.goto("/workspace-invitation?token=invitation");
    await expect(page).toHaveURL(/\/login\?redirect=/);
    await page.getByLabel("Username").fill("robin.doe");
    await page.getByLabel("Password").fill("password1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/workspace-invitation?token=invitation");
    expect(backend.requests.length).toBeGreaterThan(0);
  });

  test("signup page links to login", async ({ page, backend }) => {
    await page.goto("/signup");
    await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
    expect(backend.requests).toEqual([]);
  });

  test("reset password page renders email form", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByRole("button", { name: "Send reset link" })).toBeVisible();
  });
});
