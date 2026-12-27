import type { Page } from "@playwright/test";
import { PERSONAL } from "./support/backend";
import { SAM } from "./support/organization";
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

test.describe("log out", () => {
  const PAGE = `/w/${PERSONAL}/cvs`;

  const openAndLogOut = async (page: Page) => {
    await page.goto(PAGE);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
  };

  test.beforeEach(({ backend }) => backend.signIn());

  test("ends on the login page and closes the protected pages", async ({ page }) => {
    await openAndLogOut(page);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await page.reload();
    // Without the address of the left page: the next person must not land there.
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

    await page.goto(PAGE);
    await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(PAGE)}`);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("the next person starts from the own home page", async ({ page }) => {
    await openAndLogOut(page);
    await page.getByLabel("Username").fill("robin.doe");
    await page.getByLabel("Password").fill("password1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(`/w/${PERSONAL}`);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Personal workspace" })).toBeVisible();
  });

  test("waits for a slow answer before the login page opens", async ({ page, backend }) => {
    let answer = () => {};
    backend.logoutGate = new Promise((resolve) => (answer = resolve));
    const asked = page.waitForRequest("**/api/auth/logout");
    await openAndLogOut(page);
    await asked;
    const refreshes = () => backend.urls.filter((url) => url.endsWith("/api/auth/refresh")).length;
    const before = refreshes();
    // Enough for the login page to open and to take the session back with the cookie.
    await page.waitForTimeout(1_500);
    expect(refreshes()).toBe(before);
    await expect(page).toHaveURL(PAGE);
    expect(await page.getByRole("heading", { name: "Sign in" }).count()).toBe(0);
    answer();
    await expect(page).toHaveURL("/login");
  });

  test("works without an answer, and the left cookie opens nothing", async ({ page, backend }) => {
    backend.logoutGate = new Promise(() => {});
    await openAndLogOut(page);
    await expect(page).toHaveURL("/login", { timeout: 15_000 });
    expect(await backend.hasSession()).toBe(true);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await page.goto(PAGE);
    await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(PAGE)}`);

    await page.getByLabel("Username").fill("robin.doe");
    await page.getByLabel("Password").fill("password1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(PAGE);
  });
});

test.describe("two tabs", () => {
  test.beforeEach(({ backend }) => backend.signIn());

  test("a log-out in one tab closes the other one", async ({ page, context, backend }) => {
    const other = await context.newPage();
    await backend.install(other);
    for (const tab of [page, other]) {
      await tab.goto(`/w/${PERSONAL}/cvs`);
      await expect(tab.getByRole("heading", { name: "CVs", exact: true })).toBeVisible();
    }
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(other.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(other).toHaveURL("/login");
  });

  test("a tab of the previous person writes nothing as the next one", async ({ page, backend }) => {
    const authors: (string | undefined)[] = [];
    await page.goto("/organizations/new");
    await page.route("**/api/v1/workspaces", (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      authors.push(route.request().headers().authorization);
      return route.fulfill({ status: 401, json: { detail: "Expired" } });
    });
    await page.getByLabel("Name of the organization").fill("Team of Robin");
    // Sam has signed in through another tab, and this one has missed it.
    backend.person = SAM;
    await page.getByRole("button", { name: "Create the organization" }).click();

    await expect(page).toHaveURL(`/w/${PERSONAL}`);
    await expect(page.getByText("Sam Example").first()).toBeVisible();
    expect(authors).toHaveLength(1);
  });
});
