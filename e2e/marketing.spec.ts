import { expect, test } from "@playwright/test";

for (const path of ["/", "/pricing"]) {
  for (const locale of ["EN", "RU"]) {
    test(`${path} promises no free plan, unlimited interviews or price in ${locale}`, async ({
      page,
    }) => {
      await page.goto(path);
      await page.getByRole("button", { name: locale, exact: true }).click();
      await expect(page.getByRole("heading", { name: "Pro", exact: true })).toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        /\bfree\b|unlimited|бесплатн|безлимит|[$€₽]/i,
        // The text content also has the scripts of the page.
        { useInnerText: true },
      );
    });
  }
}
