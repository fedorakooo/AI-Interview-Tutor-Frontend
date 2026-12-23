/** Everything under `workspace` belongs to one workspace and leaves the cache when the person opens another one. */
export const WORKSPACE_SCOPE = "workspace";

const workspace = (workspaceId: string) =>
  [WORKSPACE_SCOPE, workspaceId] as const;
const interviews = (workspaceId: string) =>
  [...workspace(workspaceId), "interviews"] as const;
const interview = (workspaceId: string, sessionId: string) =>
  [...interviews(workspaceId), "one", sessionId] as const;

export const queryKeys = {
  user: {
    me: ["user", "me"] as const,
    consents: ["user", "consents"] as const,
    sourcePreferences: ["user", "source-preferences"] as const,
    dataExport: ["user", "data-export"] as const,
  },
  workspaces: ["workspaces"] as const,
  workspace: {
    all: workspace,
    entitlements: (workspaceId: string) =>
      [...workspace(workspaceId), "entitlements"] as const,
    catalogue: (workspaceId: string, language: string) =>
      [...workspace(workspaceId), "catalogue", language] as const,
    members: (workspaceId: string) =>
      [...workspace(workspaceId), "members"] as const,
    invitations: (workspaceId: string) =>
      [...workspace(workspaceId), "invitations"] as const,
    templates: (workspaceId: string) =>
      [...workspace(workspaceId), "templates"] as const,
    template: (workspaceId: string, templateId: string) =>
      [...workspace(workspaceId), "template", templateId] as const,
    cvs: (workspaceId: string) => [...workspace(workspaceId), "cvs"] as const,
    progress: (workspaceId: string) =>
      [...workspace(workspaceId), "progress"] as const,
    interviews,
    interviewList: (workspaceId: string) =>
      [...interviews(workspaceId), "list"] as const,
    interview,
    report: (workspaceId: string, sessionId: string) =>
      [...interview(workspaceId, sessionId), "report"] as const,
    transcript: (workspaceId: string, sessionId: string) =>
      [...interview(workspaceId, sessionId), "transcript"] as const,
    feedback: (workspaceId: string, sessionId: string) =>
      [...interview(workspaceId, sessionId), "feedback"] as const,
    sources: (workspaceId: string, sessionId: string) =>
      [...interview(workspaceId, sessionId), "sources"] as const,
  },
  admin: {
    users: (params?: object) => ["admin", "users", params] as const,
    opsFlags: ["admin", "ops", "flags"] as const,
    opsHealth: ["admin", "ops", "health"] as const,
  },
};
