import type { CoreSchemas } from "@/lib/api/core";

export type Workspace = CoreSchemas["WorkspaceResponse"];

/** Mirrors the rules of the Backend only to hide what it would refuse. The Backend decides. */
export function getWorkspacePermissions(workspace: Workspace) {
  const isPersonal = workspace.kind === "personal";
  const isManager = workspace.role === "owner" || workspace.role === "admin";
  return {
    canViewBilling: isManager,
    canRequestPro: isPersonal && workspace.role === "owner",
    canTrainAlone: isPersonal || workspace.personal_features_enabled,
  };
}

/** Everybody has a personal workspace, so it is the place to start from. */
export function findHomeWorkspace(workspaces: Workspace[]): Workspace | undefined {
  return workspaces.find(({ kind }) => kind === "personal") ?? workspaces[0];
}
