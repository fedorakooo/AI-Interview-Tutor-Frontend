import { expect, test } from "@playwright/test";

const PROMISES = /\bfree\b|unlimited|бесплатн|безлимит|[$€₽]/i;

for (const path of ["/", "/pricing"]) {
  for (const locale of ["EN", "RU"]) {
    test(`${path} promises no free plan, unlimited interviews or price in ${locale}`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.getByRole("button", { name: locale, exact: true }).click();
      await expect(page.getByRole("heading", { name: "Pro", exact: true })).toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        PROMISES,
        // The text content also has the scripts of the page.
        { useInnerText: true },
      );
    });
  }

  // Search engines and messengers read this and not the page. It is in the answer of the server, without scripts.
  test(`the metadata of ${path} promises nothing either`, async ({ page, request }) => {
    await page.setContent(await (await request.get(path)).text());
    const metadata = await page
      .locator("title, meta[name], meta[property]")
      .evaluateAll((elements) =>
        elements.map((element): [string, string] => [
          element.getAttribute("name") ?? element.getAttribute("property") ?? "title",
          element.getAttribute("content") ?? element.textContent ?? "",
        ]),
      );
    const values = Object.fromEntries(metadata);
    for (const name of ["title", "description", "og:title", "og:description", "twitter:description"]) {
      expect(values[name], name).toBeTruthy();
    }
    for (const [name, value] of metadata) expect(value, name).not.toMatch(PROMISES);
  });
}
