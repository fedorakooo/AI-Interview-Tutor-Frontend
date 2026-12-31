import { expect, type Page } from "@playwright/test";
import { getSetting, openSection, paceAuth } from "./stack";

/**
 * An organization can invite people only with a plan. Its owner asks for the pilot in the app, and
 * the platform team confirms the request. That team has no pages, so this step calls its API.
 */
export async function getPilot(page: Page, workspaceId: string) {
  await openSection(page, "Plan and usage");
  await page.getByRole("button", { name: "Request the pilot" }).click();
  await expect(page.getByText(/^Your request of .+ is open/)).toBeVisible();

  const api = `${getSetting("STACK_API_URL").replace(/\/$/, "")}/api/v1`;
  await paceAuth();
  const login = await page.request.post(`${api}/auth/token`, {
    form: {
      username: getSetting("STACK_ADMIN_USERNAME"),
      password: getSetting("STACK_ADMIN_PASSWORD"),
    },
  });
  expect(login.status(), "the sign-in of the platform administrator").toBe(200);
  const headers = { Authorization: `Bearer ${(await login.json()).access_token}` };

  const requests = `${api}/billing/admin/plan-requests`;
  const list = await page.request.get(`${requests}?status=open&limit=100`, { headers });
  expect(list.status(), "the open requests for a plan").toBe(200);
  const { plan_requests: open }: { plan_requests: { id: string; workspace_id: string }[] } =
    await list.json();
  const request = open.find((item) => item.workspace_id === workspaceId);
  expect(request, "the request of this organization").toBeDefined();
  const closed = await page.request.post(`${requests}/${request!.id}/close`, { headers, data: {} });
  expect(closed.status(), "the confirmation of the pilot").toBe(200);
}
