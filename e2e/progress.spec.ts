import { PERSONAL, TEAM } from "./support/backend";
import { createResult, createTopic } from "./support/progress";
import { expect, test } from "./support/test";

const PROGRESS = `/w/${PERSONAL}/progress`;

test.beforeEach(({ backend }) => backend.signIn());

test("two results show both verdicts and the change", async ({ page, backend }) => {
  backend.progress[PERSONAL] = [
    createTopic("SQL", [createResult("first", 1), createResult("second", 3, { verdict: "strong" })], {
      change: "improved",
    }),
  ];
  await page.goto(PROGRESS);
  await expect(page.getByText("Improved", { exact: true })).toBeVisible();
  const chart = page.getByRole("img", { name: "Results for SQL over time" });
  await expect(chart.locator("circle")).toHaveCount(2);

  await expect(page.getByRole("table")).toBeHidden();
  await page.getByText("All results").click();
  const rows = page.getByRole("row");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText("Dec 3, 2026");
  await expect(rows.nth(1)).toContainText("Strong");
  await expect(rows.nth(2)).toContainText("Dec 1, 2026");
  await expect(rows.nth(2)).toContainText("Weak");
  await expect(page.getByText(/partial report/i)).toHaveCount(0);
});

test("one result promises no growth and no decline", async ({ page, backend }) => {
  backend.progress[PERSONAL] = [
    createTopic("SQL", [createResult("empty", 1, { verdict: "not_assessed" }), createResult("only", 2)]),
  ];
  await page.goto(PROGRESS);
  await expect(page.getByText(/A chart appears after two assessed interviews/)).toBeVisible();
  await expect(page.getByRole("cell", { name: "Weak" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Results for/ })).toHaveCount(0);
  await expect(page.getByText(/^(Improved|Declined|No change)$/)).toHaveCount(0);
});

test("a partial report is marked while the table is closed", async ({ page, backend }) => {
  backend.progress[PERSONAL] = [
    createTopic(
      "SQL",
      [
        createResult("full", 1, { verdict: "adequate" }),
        createResult("partial", 3, { verdict: "strong", is_report_partial: true }),
      ],
      { change: "improved" },
    ),
  ];
  await page.goto(PROGRESS);
  await expect(page.getByRole("table")).toBeHidden();
  await expect(
    page.getByText("Results from partial reports: 1 of 2. The chart shows them as hollow points."),
  ).toBeVisible();

  const points = page.getByRole("img", { name: "Results for SQL over time" }).locator("circle");
  await expect(points.first()).toHaveAttribute("fill", "var(--foreground)");
  await expect(points.last()).toHaveAttribute("fill", "var(--card)");
  await points.last().hover();
  await expect(page.getByText("From a partial report").first()).toBeVisible();
});

test("personal and corporate results stay apart", async ({ page, backend }) => {
  await page.goto(PROGRESS);
  await expect(page.getByRole("heading", { name: "SQL for backend" })).toBeVisible();
  await expect(page.getByText("Incident response")).toHaveCount(0);

  await page.getByRole("combobox", { name: "Choose a workspace" }).click();
  await page.getByRole("option", { name: "Example Team" }).click();
  await expect(page).toHaveURL(`/w/${TEAM}`);
  await page.getByRole("link", { name: "Progress" }).click();
  await expect(page.getByRole("heading", { name: "Incident response" })).toBeVisible();
  await expect(page.getByText(/SQL for/)).toHaveCount(0);

  const asked = backend.requests
    .filter(({ path }) => path.endsWith("/training-progress"))
    .map(({ path }) => path);
  expect(new Set(asked)).toEqual(
    new Set([PERSONAL, TEAM].map((id) => `/api/v1/workspaces/${id}/training-progress`)),
  );
});
