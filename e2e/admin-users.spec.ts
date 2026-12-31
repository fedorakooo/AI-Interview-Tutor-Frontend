import { expect, test } from "./support/test";

test("admin search and sorting return to page one without losing the filter", async ({
  page,
  backend,
}) => {
  backend.platformRole = "PLATFORM_ADMIN";
  await backend.signIn();
  const queries: URLSearchParams[] = [];
  await page.route(/\/api\/v1\/users\?/, (route) => {
    const query = new URL(route.request().url()).searchParams;
    queries.push(query);
    const total = query.has("filter_by_name") ? 11 : 25;
    return route.fulfill({ json: { users: [], total } });
  });

  await page.goto("/admin/users");
  const next = page.getByRole("button", { name: "Next", exact: true });
  await next.click();
  await expect(page.getByText("Page 2 of 3")).toBeVisible();

  const search = page.getByRole("textbox", { name: "Search by name" });
  await search.fill("  Robin  ");
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  expect(queries.at(-1)?.get("filter_by_name")).toBe("Robin");

  await next.click();
  await expect(page.getByText("Page 2 of 2")).toBeVisible();
  await page.getByRole("combobox", { name: "Sort by" }).click();
  await page.getByRole("option", { name: "Username" }).click();
  await expect(page.getByText("Page 1 of 2")).toBeVisible();
  expect(queries.at(-1)?.get("sort_by")).toBe("username");
  expect(queries.at(-1)?.get("filter_by_name")).toBe("Robin");

  await search.clear();
  await expect(page.getByText("Page 1 of 3")).toBeVisible();
  expect(queries.at(-1)?.has("filter_by_name")).toBe(false);
});
