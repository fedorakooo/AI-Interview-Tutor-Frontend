import type { Page } from "@playwright/test";
import { PERSONAL, TEAM } from "./support/backend";
import { FakeBilling, PAYMENT_SITE } from "./support/billing";
import { SAM } from "./support/organization";
import { expect, test } from "./support/test";

/** The site of the payment provider. It returns to the address that names the workspace. */
async function installPaymentSite(
  page: Page,
  baseURL: string | undefined,
  workspaceId: string,
): Promise<void> {
  const address = `${baseURL}/workspace-plan?workspace_id=${workspaceId}`;
  await page.route(`${PAYMENT_SITE}/**`, (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<h1>Payment page</h1>
        <a href="${address}&payment=success">Pay</a>
        <a href="${address}&payment=cancelled">Back</a>
        <a href="${address}">Return</a>`,
    }),
  );
}

test.describe("a personal workspace", () => {
  const PLAN = `/w/${PERSONAL}/plan`;
  let billing: FakeBilling;

  test.beforeEach(async ({ page, backend, baseURL }) => {
    billing = new FakeBilling("personal");
    backend.billing = billing;
    await installPaymentSite(page, baseURL, PERSONAL);
    await backend.signIn();
  });

  test("Pro appears only after the provider confirms the payment", async ({ page, backend }) => {
    await page.goto(PLAN);
    await expect(page.getByText("$15.00 a month")).toBeVisible();
    await expect(page.getByRole("button", { name: "Request Pro" })).toHaveCount(0);
    await page.getByRole("button", { name: "Pay for Pro" }).click();
    expect(backend.bodyOf("POST", "/billing/checkout")).toEqual({
      plan: "pro",
    });
    await page.getByRole("link", { name: "Pay" }).click();

    await expect(page).toHaveURL(`${PLAN}?payment=success`);
    await expect(page.getByText("We are checking the payment")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Trial" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pay for Pro" })).toBeDisabled();
    billing.confirm();
    await expect(page.getByText("The payment is confirmed")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Pro", exact: true })).toBeVisible();
    await expect(page.getByText("It renews on Jan 1, 2027.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pay for Pro" })).toHaveCount(0);
  });

  test("an abandoned payment changes nothing", async ({ page }) => {
    await page.goto(PLAN);
    await page.getByRole("button", { name: "Pay for Pro" }).click();
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page.getByText("The payment was not finished")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pay for Pro" })).toBeEnabled();
  });

  test("a pack has a balance of its own", async ({ page }) => {
    billing.activate();
    await page.goto(PLAN);
    await page.getByRole("button", { name: "Buy the pack of 10" }).click();
    await page.getByRole("link", { name: "Pay" }).click();
    await expect(page.getByText("We are checking the payment")).toBeVisible();
    await expect(page.getByText("10 of 10 left")).toHaveCount(0);
    billing.confirm();
    await expect(page.getByText("10 of 10 left")).toBeVisible();
    await expect(page.getByText("The payment is confirmed")).toBeVisible();
    await page.goto(`/w/${PERSONAL}/interviews/new`);
    await expect(page.getByText("Interviews left: 40")).toBeVisible();
  });

  test("the subscription is cancelled and resumed", async ({ page }) => {
    billing.activate();
    await page.goto(PLAN);
    await page.getByRole("button", { name: "Cancel the subscription" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Cancel the subscription" }).click();
    await expect(page.getByText(/wait for the confirmation/)).toBeVisible();
    billing.confirm();
    await expect(page.getByText(/It is cancelled and works until Jan 1, 2027/)).toBeVisible();
    await page.getByRole("button", { name: "Keep the subscription" }).click();
    billing.confirm();
    await expect(page.getByText("It renews on Jan 1, 2027.")).toBeVisible();
  });

  test("an overdue payment opens the portal", async ({ page }) => {
    billing.activate({
      status: "past_due",
      grace_until: "2027-01-08T10:00:00Z",
    });
    await page.goto(PLAN);
    await expect(page.getByText(/still works until Jan 8, 2027/)).toBeVisible();
    await page.getByRole("button", { name: "Pay or change the card" }).click();
    await expect(page.getByRole("heading", { name: "Payment page" })).toBeVisible();
    await page.getByRole("link", { name: "Return" }).click();
    await expect(page).toHaveURL(PLAN);
  });

  test("the end of the trial leads to the prices", async ({ page, backend }) => {
    backend.usedInterviews = 3;
    await page.goto(`/w/${PERSONAL}/interviews/new`);
    await page.getByRole("link", { name: "See the plans" }).click();
    await expect(page.getByRole("button", { name: "Pay for Pro" })).toBeVisible();
  });

  test("without offers Pro is requested like before", async ({ page }) => {
    billing.areOffersOn = false;
    await page.goto(PLAN);
    await expect(page.getByRole("button", { name: "Request Pro" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Choose a plan" })).toHaveCount(0);
  });
});

test.describe("an organization", () => {
  const PLAN = `/w/${TEAM}/plan`;
  let billing: FakeBilling;

  test.beforeEach(async ({ page, backend, baseURL }) => {
    billing = new FakeBilling("organization");
    backend.billing = billing;
    backend.person = SAM;
    await installPaymentSite(page, baseURL, TEAM);
    await backend.signIn();
  });

  test("the payment returns to the organization", async ({ page, backend }) => {
    await page.goto(PLAN);
    await expect(page.getByRole("button", { name: "Request Team" })).toBeVisible();
    await page.getByLabel("Number of seats").fill("4");
    await expect(page.getByText("Total: $80.00 a month")).toBeVisible();
    await page.getByRole("button", { name: "Pay for Team" }).click();
    await page.getByRole("link", { name: "Pay" }).click();
    await expect(page).toHaveURL(`${PLAN}?payment=success`);
    expect(backend.bodyOf("POST", "/billing/checkout")).toEqual({
      plan: "team",
      seats: 4,
    });
    billing.confirm();
    await expect(page.getByText("Paid seats: 4, taken: 2")).toBeVisible();
  });

  test("a return to another browser opens the organization and waits there", async ({
    page,
    backend,
  }) => {
    const back = `/workspace-plan?workspace_id=${TEAM}&payment=success`;
    await backend.signOut();
    await page.goto(back);
    await expect(page).toHaveURL(`/login?redirect=${encodeURIComponent(back)}`);
    await backend.signIn();
    await page.goto(back);
    await expect(page).toHaveURL(`${PLAN}?payment=success`);
    await expect(page.getByText("We are checking the payment")).toBeVisible();
    await expect(page.getByRole("button", { name: "Pay for Team" })).toBeDisabled();
    expect(await page.evaluate(() => sessionStorage.getItem("ait_checkout"))).toBeNull();
    billing.activate({}, 4);
    await expect(page.getByText("The payment is confirmed")).toBeVisible();
    await expect(page.getByText("Paid seats: 4, taken: 2")).toBeVisible();
  });

  test("a return never takes an older purchase for a new one", async ({ page }) => {
    await page.clock.install();
    billing.activate({}, 5);
    billing.addPack();
    await page.goto(`/workspace-plan?workspace_id=${TEAM}&payment=success`);
    await expect(page.getByText("10 of 10 left")).toBeVisible();
    await expect(page.getByText("We are checking the payment")).toBeVisible();
    await page.clock.runFor(125_000);
    await expect(page.getByText("There is no new confirmation yet")).toBeVisible();
    await expect(page.getByText("The payment is confirmed")).toHaveCount(0);
  });

  test("the address wins over the memory of the tab", async ({ page }) => {
    await page.goto(PLAN);
    await page.evaluate(
      (workspaceId) =>
        sessionStorage.setItem(
          "ait_checkout",
          JSON.stringify({ workspaceId, kind: "plan", knownPacks: [] }),
        ),
      PERSONAL,
    );
    await page.goto(`/workspace-plan?workspace_id=${TEAM}`);
    await expect(page).toHaveURL(PLAN);
    // The older links name no workspace.
    await page.goto("/workspace-plan");
    await expect(page).toHaveURL(`/w/${PERSONAL}/plan`);
  });

  test("added seats wait for the bank and can be given up", async ({ page, backend }) => {
    billing.activate({}, 5);
    billing.isBankAsking = true;
    await page.goto(PLAN);
    const change = page.getByRole("button", { name: "Change the seats" });
    await page.getByLabel("Number of seats").fill("8");
    await change.click();
    await page.getByRole("dialog").getByRole("button", { name: "Change the seats" }).click();
    const link = page.getByRole("link", { name: /Pay for the added seats/ });
    await expect(link).toHaveAttribute("href", `${PAYMENT_SITE}/invoice`);
    billing.confirm();

    await page.reload();
    await expect(page.getByText(/There will be 8 seats/)).toBeVisible();
    await expect(link).toHaveCount(0);
    await page.getByRole("button", { name: "Try to pay again" }).click();
    await expect(link).toBeVisible();
    expect(backend.bodyOf("PUT", "/billing/seats")).toEqual({ seats: 8 });
    billing.confirm();

    await page.getByRole("button", { name: "Cancel the added seats" }).click();
    billing.confirm();
    await expect(page.getByText("Paid seats: 5, taken: 2")).toBeVisible();
    await expect(page.getByLabel("Number of seats")).toHaveValue("5");
  });

  test("a refused card and a busy payment are explained", async ({ page }) => {
    billing.activate({}, 5);
    billing.refusal = [402, "SEATS_NOT_PAID"];
    await page.goto(PLAN);
    await page.getByLabel("Number of seats").fill("6");
    await page.getByRole("button", { name: "Change the seats" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Change the seats" }).click();
    await expect(dialog.getByText(/number of seats has not changed/)).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();

    billing.refusal = [503, "PAYMENT_BUSY"];
    await page.getByRole("button", { name: "Invoices and card" }).click();
    await expect(page.getByText(/has not finished yet/)).toBeVisible();
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: "Payment page" })).toBeVisible();
  });
});
