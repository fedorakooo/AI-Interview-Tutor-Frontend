import { expect, test } from "@playwright/test";
import { confirmEmail, createPerson, readLinkFromEmail, signUp } from "./support/account";
import { getPilot } from "./support/plans";
import { createScreenshots, getCurrentWorkspaceId, open, openSection, reload } from "./support/stack";

test("two people in two browsers: an owner invites, and a new member joins", async ({
  page: owner,
  browser,
}) => {
  const ownerPerson = createPerson("Olivia");
  const memberPerson = createPerson("Marten");
  const organization = `Example Team ${Date.now()}`;
  const shoot = createScreenshots("corporate");
  let workspaceId = "";

  await test.step("the owner creates an organization", async () => {
    await open(owner, "/signup");
    await signUp(owner, ownerPerson);
    await confirmEmail(owner, ownerPerson);
    await openSection(owner, "New organization");
    await owner.getByLabel("Name of the organization").fill(organization);
    await owner.getByRole("button", { name: "Create the organization" }).click();
    await expect(owner.getByRole("heading", { name: organization })).toBeVisible();
    workspaceId = await getCurrentWorkspaceId(owner);
    await shoot(owner, "organization");
  });

  await test.step("the owner invites a person by email", async () => {
    await openSection(owner, "Members");
    const needsPlan = owner.getByText("Invitations need an active plan");
    // A self-hosted installation has no plans and only counts the people.
    const seats = owner.getByText(/^(Seats taken|Members and pending invitations):/);
    await expect(needsPlan.or(seats)).toBeVisible();
    if (await needsPlan.isVisible()) {
      await getPilot(owner, workspaceId);
      await reload(owner);
      await openSection(owner, "Members");
      await expect(seats).toBeVisible();
    }
    await owner.getByLabel("Email").fill(memberPerson.email);
    await owner.getByRole("button", { name: "Send the invitation" }).click();
    await expect(
      owner.getByText(`The invitation is on its way to ${memberPerson.email}.`),
    ).toBeVisible();
    await shoot(owner, "invitation-sent");
  });

  const memberContext = await browser.newContext({ locale: "en-US" });
  const member = await memberContext.newPage();

  await test.step("the second person signs up through the link and joins", async () => {
    const invitation = await readLinkFromEmail(member, memberPerson.email, /^invitation to/i);
    await open(member, invitation);
    await expect(member).toHaveURL(/\/login\?/);
    await member.getByRole("link", { name: "Sign up" }).click();
    await shoot(member, "member-sign-up");
    await signUp(member, memberPerson);
    // The sign-up leads back to the invitation.
    await expect(member.getByRole("heading", { name: "Workspace invitation" })).toBeVisible();

    await confirmEmail(member, memberPerson);
    await open(member, invitation);
    await expect(member.getByText(`You are signed in as ${memberPerson.email}.`)).toBeVisible();
    await shoot(member, "invitation");
    await member.getByRole("button", { name: "Accept the invitation" }).click();
    await expect(member.getByRole("heading", { name: organization })).toBeVisible();
    expect(await getCurrentWorkspaceId(member)).toBe(workspaceId);
    await expect(member.getByRole("link", { name: "Members", exact: true })).toHaveCount(0);
    await shoot(member, "member-workspace");
  });

  await test.step("the owner sees the new member", async () => {
    await reload(owner);
    await expect(owner.getByRole("main").getByText(memberPerson.email)).toBeVisible();
    await expect(owner.getByText("There are no pending invitations.")).toBeVisible();
    await shoot(owner, "members");
  });

  await memberContext.close();
});
