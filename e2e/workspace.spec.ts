import type { Page } from "@playwright/test";
import { PERSONAL, SESSION, TEAM, type FakeBackend } from "./support/backend";
import { expect, test } from "./support/test";

async function finishInterview(page: Page, backend: FakeBackend): Promise<void> {
  backend.startInterview();
  await page.goto(`/w/${PERSONAL}/interviews/${SESSION}`);
  await expect(page.getByRole("log").getByText("Tell me about yourself")).toBeVisible();
  await page.getByRole("button", { name: "End the interview" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "End the interview" }).click();
  await expect(page).toHaveURL(`/w/${PERSONAL}/interviews/${SESSION}/report`);
}

test.beforeEach(async ({ backend }) => {
  await backend.signIn();
});

test("another workspace starts without the data of the previous one", async ({ page, backend }) => {
  backend.startInterview();
  await page.goto(`/w/${PERSONAL}/interviews`);
  await expect(page.getByRole("link", { name: /Python backend/ })).toBeVisible();

  await page.getByRole("combobox", { name: "Choose a workspace" }).click();
  await page.getByRole("option", { name: "Example Team" }).click();
  await expect(page).toHaveURL(`/w/${TEAM}`);
  await expect(page.getByText("No interviews yet")).toBeVisible();
  await expect(page.getByText("Python backend")).toBeHidden();
  // The person is a plain member there, so the plan is not requested.
  const requested = backend.requests.map(({ path }) => path);
  expect(requested).not.toContain(`/api/v1/workspaces/${TEAM}/billing/entitlements`);

  const count = () =>
    backend.requests.filter(({ path }) => path === `/api/v1/workspaces/${PERSONAL}/interview-sessions`)
      .length;
  const before = count();
  await page.goBack();
  await expect(page.getByRole("link", { name: /Python backend/ })).toBeVisible();
  expect(count()).toBeGreaterThan(before);
});

test("a partial report explains why it has no percentage", async ({ page, backend }) => {
  backend.isPartial = true;
  await finishInterview(page, backend);
  await expect(page.getByText(/There is no overall percentage/)).toBeVisible();
  await expect(page.getByText(/72%/)).toBeHidden();
});

test("the page waits for the report", async ({ page, backend }) => {
  backend.isReportReady = false;
  await finishInterview(page, backend);
  await expect(page.getByRole("heading", { name: "We are preparing the report" })).toBeVisible();
  backend.isReportReady = true;
  await expect(page.getByText("72%", { exact: true })).toBeVisible({ timeout: 15_000 });
});

test("a complaint gives access to the transcript only with its own checkbox", async ({
  page,
  backend,
}) => {
  await finishInterview(page, backend);
  await page.getByRole("button", { name: "The score is wrong" }).click();
  await page.getByLabel("Your comment").fill("I did talk about indexes");
  await expect(page.getByRole("checkbox")).not.toBeChecked();
  await page.getByRole("button", { name: "Send the complaint" }).click();
  await expect(page.getByText(/The team has no access to the transcript/)).toBeVisible();
  expect(backend.bodyOf("PUT", "/report-feedback")).toEqual({
    comment: "I did talk about indexes",
    transcript_access_granted: false,
  });
});

test("the preferred format of the sources is saved", async ({ page, backend }) => {
  await page.goto("/profile");
  await page.getByRole("combobox", { name: "Preferred format" }).click();
  await page.getByRole("option", { name: "Book" }).click();
  await expect(page.getByRole("combobox", { name: "Preferred format" })).toHaveText(/Book/);
  expect(backend.bodyOf("PUT", "/source-preferences")).toEqual({ preferred_format: "book" });
});

test("the end of the trial offers Pro and keeps the history", async ({ page, backend }) => {
  backend.usedInterviews = 3;
  await page.goto(`/w/${PERSONAL}/interviews/new`);
  await expect(page.getByRole("heading", { name: "The trial is over" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start the interview" })).toBeHidden();
  await page.getByRole("button", { name: "Request Pro" }).click();
  await expect(page.getByText(/Your request of/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the history" })).toBeVisible();
});

test("topics with the same id from two templates stay apart", async ({ page }) => {
  await page.goto(`/w/${PERSONAL}/progress`);
  await expect(page.getByRole("img", { name: /SQL for analysts/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /SQL for backend/ })).toBeVisible();
});

test("the link of an email leads to the report of its workspace", async ({ page }) => {
  await page.goto(`/interview-report?workspace_id=${PERSONAL}&session_id=${SESSION}`);
  await expect(page).toHaveURL(`/w/${PERSONAL}/interviews/${SESSION}/report`);
});

test("the interface switches to Russian", async ({ page }) => {
  await page.goto(`/w/${PERSONAL}`);
  await page.getByRole("button", { name: "RU", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Личное пространство" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
});
