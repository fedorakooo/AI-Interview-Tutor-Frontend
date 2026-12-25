import type { CoreSchemas } from "@/lib/api/core";

export type Workspace = CoreSchemas["WorkspaceResponse"];

/** Mirrors the rules of the Backend only to hide what it would refuse. The Backend decides. */
export function getWorkspacePermissions(workspace: Workspace) {
  const isPersonal = workspace.kind === "personal";
  const isManager = workspace.role === "owner" || workspace.role === "admin";
  const isOrganizationManager = !isPersonal && isManager;
  const isOrganizationOwner = !isPersonal && workspace.role === "owner";
  return {
    canViewBilling: isManager,
    canManagePayments: isManager,
    canRequestPro: isPersonal && workspace.role === "owner",
    canRequestTeam: isOrganizationOwner,
    canManageMembers: isOrganizationManager,
    canManageAdmins: isOrganizationOwner,
    canManageSettings: isOrganizationManager,
    canManageTemplates: isOrganizationManager,
    canOwnOrganization: isOrganizationOwner,
    canTrainAlone: isPersonal || workspace.personal_features_enabled,
  };
}

/** Whether the person may remove a member, or cancel an invitation, with this role. */
export function canManageRole(workspace: Workspace, role: Workspace["role"]): boolean {
  const { canManageMembers, canManageAdmins } = getWorkspacePermissions(workspace);
  if (role === "owner") return false;
  return role === "admin" ? canManageAdmins : canManageMembers;
}

/** Everybody has a personal workspace, so it is the place to start from. */
export function findHomeWorkspace(workspaces: Workspace[]): Workspace | undefined {
  return workspaces.find(({ kind }) => kind === "personal") ?? workspaces[0];
}
