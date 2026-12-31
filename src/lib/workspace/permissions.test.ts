import { describe, expect, it, vi } from "vitest";
import { buildWorkspaceNavigation } from "@/components/layout/navigation";
import { canManageRole, getWorkspacePermissions, type Workspace } from "./permissions";

vi.mock("@/extension/navigation", () => ({ extensionNavigation: () => [] }));

const workspace = (changes: Partial<Workspace>): Workspace => ({
  id: "team",
  kind: "organization",
  name: "Example Team",
  role: "member",
  owner_user_id: "owner",
  personal_features_enabled: false,
  retention_days: 365,
  created_at: "2026-12-01T10:00:00Z",
  ...changes,
});

describe("permissions of an organization", () => {
  it("leave the ownership, the admins and the plan requests to the owner", () => {
    const admin = getWorkspacePermissions(workspace({ role: "admin" }));
    expect(admin).toMatchObject({
      canManageMembers: true,
      canManageTemplates: true,
      canManageSettings: true,
      canViewBilling: true,
      canManageAdmins: false,
      canOwnOrganization: false,
      canRequestTeam: false,
    });
    const owner = getWorkspacePermissions(workspace({ role: "owner" }));
    expect(Object.entries(owner).filter(([, isAllowed]) => !isAllowed)).toEqual([
      ["canRequestPro", false],
      ["canTrainAlone", false],
    ]);
  });

  it("let an admin remove members only", () => {
    const admin = workspace({ role: "admin" });
    expect(
      (["owner", "admin", "member"] as const).filter((role) => canManageRole(admin, role)),
    ).toEqual(["member"]);
  });

  it("give the owner of a personal workspace nothing of an organization", () => {
    const personal = getWorkspacePermissions(workspace({ kind: "personal", role: "owner" }));
    expect(personal).toMatchObject({
      canRequestPro: true,
      canTrainAlone: true,
      canManageMembers: false,
      canOwnOrganization: false,
    });
  });
});

it("shows a member only the sections that open for them", () => {
  const labels = buildWorkspaceNavigation(workspace({})).map(({ label }) => label);
  expect(labels).toEqual([
    "nav.overview",
    "nav.history",
    "nav.progress",
    "nav.cvs",
    "nav.organization",
  ]);
});

it("shows the sections that the Backend has", () => {
  const labels = buildWorkspaceNavigation(workspace({}), { knowledge: true, quizzes: true }).map(
    ({ label }) => label,
  );
  expect(labels).toEqual(expect.arrayContaining(["nav.knowledge", "nav.quizzes"]));
});

it("names the page about the plan after what the installation has", () => {
  const owner = workspace({ role: "owner" });
  const labels = (label: "usage.title" | null) =>
    buildWorkspaceNavigation(owner, undefined, label).map((item) => item.label);
  expect(labels("usage.title")).toContain("usage.title");
  expect(labels("usage.title")).not.toContain("nav.plan");
  // Unknown yet: the wrong name must not flash.
  expect(labels(null)).not.toContain("nav.plan");
});

it("shows the payments of an organization only to the owner and the admins", () => {
  const canPay = (["owner", "admin", "member"] as const).map(
    (role) => getWorkspacePermissions(workspace({ role })).canManagePayments,
  );
  expect(canPay).toEqual([true, true, false]);
});
