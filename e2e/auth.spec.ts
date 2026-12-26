import { test, expect } from "@playwright/test";

test.describe("auth flow", () => {
  test("login page renders sign in form", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
    await expect(page.getByRole("button", { name: /sign in/i })).toBeVisible();
  });

  test("signup page links to login", async ({ page }) => {
    await page.goto("/signup");
    const login = page.getByRole("link", { name: /sign in/i });
    await expect(login).toBeVisible();
    await expect(login).toHaveAttribute("href", "/login");
  });

  test("reset password page renders email form", async ({ page }) => {
    await page.goto("/reset-password");
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByRole("button", { name: /send reset link/i })).toBeVisible();
  });
});
