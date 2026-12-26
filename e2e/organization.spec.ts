import { FakeBackend, SESSION, TEAM } from "./support/backend";
import { KIM, ROBIN, SAM } from "./support/organization";
import { expect, test } from "./support/test";

const HOME = `/w/${TEAM}`;

test("the owner invites a person, who joins and starts a self-training", async ({
  page,
  backend,
  browser,
  baseURL,
}) => {
  const { organization } = backend;
  organization.members = [{ person: SAM, role: "owner" }];
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/members`);
  await expect(page.getByText("Seats taken: 1 of 5")).toBeVisible();
  await page.getByLabel("Email").fill(KIM.email);
  await page.getByRole("button", { name: "Send the invitation" }).click();
  await expect(page.getByText(`The invitation is on its way to ${KIM.email}.`)).toBeVisible();
  await expect(page.getByText("Seats taken: 2 of 5")).toBeVisible();
  expect(backend.bodyOf("POST", "/invitations")).toEqual({ email: KIM.email, role: "member" });

  const context = await browser.newContext({ baseURL });
  const memberPage = await context.newPage();
  const member = new FakeBackend(context, KIM, organization);
  await member.install(memberPage);
  await memberPage.goto(`/workspace-invitation?token=${organization.invitations[0]?.token}`);

  await expect(memberPage.getByRole("note")).toContainText("You are opening an invitation");
  await memberPage.getByLabel("Username").fill(KIM.username);
  await memberPage.getByLabel("Password").fill("password1");
  await memberPage.getByRole("button", { name: "Sign in" }).click();
  await memberPage.getByRole("button", { name: "Accept the invitation" }).click();
  await expect(memberPage).toHaveURL(HOME);
  await expect(memberPage.getByRole("heading", { name: "Example Team" })).toBeVisible();
  const menu = memberPage.getByRole("navigation", { name: "Navigation" });
  await expect(menu.getByRole("link", { name: "New interview" })).toBeVisible();
  for (const name of ["Members", "Templates", "Plan and usage"]) {
    await expect(menu.getByRole("link", { name })).toBeHidden();
  }

  await menu.getByRole("link", { name: "New interview" }).click();
  await memberPage.getByRole("radio", { name: /Python backend/ }).click();
  await memberPage.getByRole("button", { name: "Start the interview" }).click();
  await expect(memberPage).toHaveURL(`${HOME}/interviews/${SESSION}`);
  await expect(memberPage.getByText("Tell me about yourself")).toBeVisible();

  await page.reload();
  await expect(page.getByText(KIM.email)).toBeVisible();
  await expect(page.getByText("There are no pending invitations.")).toBeVisible();
  await context.close();
});

test("an invitation for another address offers to change the account", async ({
  page,
  backend,
}) => {
  backend.organization.members = [{ person: SAM, role: "owner" }];
  backend.organization.invitations = [
    { id: "invitation", token: "secret", email: KIM.email, role: "member" },
  ];
  await backend.signIn();
  await page.goto("/workspace-invitation?token=secret");
  await expect(page.getByText(`You are signed in as ${ROBIN.email}.`)).toBeVisible();
  await page.getByRole("button", { name: "Accept the invitation" }).click();
  await expect(page.getByText(/The invitation was sent to another email/)).toBeVisible();

  backend.person = KIM;
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page).toHaveURL(/\/login\?redirect=/);
  await page.getByLabel("Username").fill(KIM.username);
  await page.getByLabel("Password").fill("password1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Accept the invitation" }).click();
  await expect(page).toHaveURL(HOME);
});

test("an unconfirmed email is explained on the page of the invitation", async ({
  page,
  backend,
}) => {
  backend.isEmailVerified = false;
  backend.organization.members = [{ person: SAM, role: "owner" }];
  backend.organization.invitations = [
    { id: "invitation", token: "secret", email: ROBIN.email, role: "member" },
  ];
  await backend.signIn();
  await page.goto("/workspace-invitation?token=secret");
  await expect(page.getByText(/Confirm this email first/)).toBeVisible();
  await page.getByRole("button", { name: "Accept the invitation" }).click();
  await expect(page.getByText("Confirm your email first.", { exact: true })).toBeVisible();
});

test("an invitation says why there is no seat", async ({ page, backend }) => {
  backend.organization.seats = 2;
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/members`);
  await expect(page.getByText("There are no free seats")).toBeVisible();
  await expect(page.getByText(/2 of 2 seats are taken/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Send the invitation" })).toBeDisabled();
  await page.getByRole("link", { name: "Request a plan" }).click();
  await expect(page).toHaveURL(`${HOME}/plan`);
});

test("a seat that is taken meanwhile is explained too", async ({ page, backend }) => {
  backend.organization.seats = 3;
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/members`);
  await expect(page.getByText("Seats taken: 2 of 3")).toBeVisible();
  backend.organization.seats = 2;
  await page.getByLabel("Email").fill(KIM.email);
  await page.getByRole("button", { name: "Send the invitation" }).click();
  await expect(page.getByText(/There are no free seats\. Members/)).toBeVisible();
});

test("an admin sees nothing that only the owner may do", async ({ page, backend }) => {
  backend.organization.setRole(ROBIN.id, "admin");
  backend.organization.members.push({ person: KIM, role: "member" });
  await backend.signIn();

  await page.goto(`${HOME}/members`);
  await expect(page.getByRole("button", { name: "Remove Kim Example" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Sam Example" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Remove Robin Example" })).toBeHidden();
  await expect(page.getByRole("combobox", { name: /Role/ })).toHaveCount(0);

  await page.goto(`${HOME}/settings`);
  await expect(page.getByRole("checkbox", { name: /train on their own/ })).toBeVisible();
  await expect(page.getByText(/Ask the owner to remove you/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Transfer the ownership" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Close the organization" })).toBeHidden();

  await page.goto(`${HOME}/plan`);
  await expect(page.getByText("3 of 5 taken")).toBeVisible();
  await expect(page.getByRole("button", { name: /Request/ })).toHaveCount(0);
});

test("a plain member opens the pages of the managers by address", async ({ page, backend }) => {
  await backend.signIn();
  for (const [path, text] of [
    ["members", "Only the owner and the admins of the organization see this page"],
    ["templates", "Only the owner and the admins of the organization see this page"],
    ["templates/new", "Only the owner and the admins of the organization see this page"],
    ["templates/template-1", "Only the owner and the admins of the organization see this page"],
    ["plan", "Only the owner and the admins of the workspace see this page"],
  ] as const) {
    await page.goto(`${HOME}/${path}`);
    await expect(page.getByText(text)).toBeVisible();
  }
  await page.waitForLoadState("networkidle");
  const asked = backend.requests.map(({ path }) => path);
  expect(asked).toContain("/api/v1/workspaces");
  expect(
    asked.filter((path) => /\/(members|invitations|training-templates|billing)/.test(path)),
  ).toEqual([]);
});

test("a refusal is explained, and the page takes the new role", async ({ page, backend }) => {
  backend.organization.setRole(ROBIN.id, "admin");
  await backend.signIn();
  await page.goto(`${HOME}/settings`);
  await page.getByLabel("Name of the organization").fill("New name");
  backend.organization.setRole(ROBIN.id, "member");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText(/Ask the owner or an admin to remove you/)).toBeVisible();
  await expect(page.getByLabel("Name of the organization")).toBeHidden();
  expect(backend.organization.name).toBe("Example Team");
});

test("the owner changes a role and removes a member after a question", async ({
  page,
  backend,
}) => {
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/members`);
  await page.getByRole("combobox", { name: "Role of Robin Example" }).click();
  await page.getByRole("option", { name: "Admin" }).click();
  await expect(page.getByRole("combobox", { name: "Role of Robin Example" })).toHaveText(/Admin/);
  expect(backend.organization.roleOf(ROBIN.id)).toBe("admin");

  await page.getByRole("button", { name: "Remove Robin Example" }).click();
  expect(backend.organization.roleOf(ROBIN.id)).toBe("admin");
  await page.getByRole("dialog").getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByText(ROBIN.email)).toBeHidden();
  expect(backend.organization.roleOf(ROBIN.id)).toBeUndefined();
});

test("a member without self-training sees an explanation", async ({ page, backend }) => {
  backend.organization.isSelfTrainingOn = false;
  await backend.signIn();
  await page.goto(`${HOME}/interviews/new`);
  await expect(page.getByRole("heading", { name: /Own training is off/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start the interview" })).toBeHidden();
  await page.getByRole("link", { name: "Open the personal workspace" }).click();
  await expect(page.getByRole("heading", { name: "Personal workspace" })).toBeVisible();
});

test("a new organization asks for a plan", async ({ page, backend }) => {
  backend.organization.members = [];
  await backend.signIn();
  await page.goto("/organizations/new");
  await page.getByLabel("Name of the organization").fill("Fresh Team");
  await page.getByRole("button", { name: "Create the organization" }).click();
  await expect(page.getByRole("heading", { name: "Fresh Team" })).toBeVisible();
  await page.getByRole("main").getByRole("link", { name: "Plan and usage" }).click();
  await page.getByRole("button", { name: "Request the pilot" }).click();
  await expect(page.getByText(/Your request of/)).toBeVisible();
  expect(backend.bodyOf("POST", "/plan-requests")).toEqual({ plan: "team_pilot" });
});

test("the owner transfers the ownership and becomes an admin", async ({ page, backend }) => {
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/settings`);
  await page.getByRole("combobox", { name: "New owner" }).click();
  await page.getByRole("option", { name: /Robin Example/ }).click();
  await page.getByRole("button", { name: "Transfer", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Transfer", exact: true }).click();
  await expect(page.getByText("Your role: Admin")).toBeVisible();
  expect(backend.organization.roleOf(ROBIN.id)).toBe("owner");
});

test("the organization closes only after its name is typed", async ({ page, backend }) => {
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/settings`);
  await expect(page.getByText(/In 30 days its data is deleted/)).toBeVisible();
  await page.getByRole("button", { name: "Close the organization" }).click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Close the organization" });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole("textbox").fill("Example Team");
  await confirm.click();
  await expect(page.getByRole("heading", { name: "Personal workspace" })).toBeVisible();
  expect(backend.organization.isClosed).toBe(true);
});

test("a draft from a text is saved, published and archived", async ({ page, backend }) => {
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`${HOME}/templates/new`);
  await page.getByLabel("Text for the draft").fill("We need people who know SQL and queues");
  await page.getByRole("button", { name: "Prepare a draft" }).click();
  await expect(page.getByText("AI wrote this draft")).toBeVisible();
  const publish = page.getByRole("button", { name: "Publish", exact: true });
  await expect(publish).toBeDisabled();

  await page.getByLabel("Weight, %").first().fill("50");
  await page.getByRole("button", { name: "Save the draft" }).click();
  await expect(page.getByText("The weights must total 100.")).toBeVisible();
  expect(backend.bodyOf("PUT", "/draft")).toBeUndefined();

  await page.getByLabel("Weight, %").last().fill("50");
  await page.getByRole("button", { name: "Save the draft" }).click();
  await expect(page.getByText("AI wrote this draft")).toBeHidden();
  expect(backend.bodyOf("PUT", "/draft")).toMatchObject({
    template: {
      topics: [
        { id: "sql", weight: 50 },
        { id: "queues", weight: 50 },
      ],
    },
  });

  await publish.click();
  await expect(page.getByText("Version 1 is published.")).toBeVisible();
  await page.getByRole("button", { name: "Move to the archive" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Move to the archive" }).click();
  await expect(page.getByText("This template is in the archive")).toBeVisible();
  await expect(page.getByLabel("Title")).toBeDisabled();
});

test("a link of an email leads into its workspace", async ({ page, backend }) => {
  backend.person = SAM;
  await backend.signIn();
  await page.goto(`/workspace-page/members?workspace_id=${TEAM}`);
  await expect(page).toHaveURL(`${HOME}/members`);
});
