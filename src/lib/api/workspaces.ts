import { core, inWorkspace, WORKSPACE, type CoreSchemas } from "./core";

export type Cv = CoreSchemas["CvResponse"];
export type Consent = CoreSchemas["ConsentResponse"];
export type Member = CoreSchemas["MemberResponse"];
export type Invitation = CoreSchemas["InvitationResponse"];
export type AssignableRole = CoreSchemas["MemberRoleRequest"]["role"];
export type RequestedPlan = CoreSchemas["PlanRequestCreateRequest"]["plan"];
export type Entitlements = Omit<CoreSchemas["EntitlementsResponse"], "quizzes"> & {
  quizzes: CoreSchemas["QuizAllowanceResponse"] | null;
};
type NewField = "is_unlimited" | "packs" | "payment" | "quizzes";
/** A Backend without the packs, the online payments and the quizzes leaves their fields out. */
type AnyEntitlements = Omit<Entitlements, NewField> & Partial<Pick<Entitlements, NewField>>;

export const MAX_CV_BYTES = 10 * 1024 * 1024;

export const workspacesApi = {
  list: () => core.get("/api/v1/workspaces"),

  getEntitlements: async (workspaceId: string): Promise<Entitlements> => {
    const found: AnyEntitlements = await core.get(`${WORKSPACE}/billing/entitlements`, inWorkspace(workspaceId));
    return {
      ...found,
      is_unlimited: found.is_unlimited ?? false,
      packs: found.packs ?? [],
      payment: found.payment ?? null,
      quizzes: found.quizzes ?? null,
    };
  },

  create: (name: string) => core.post("/api/v1/workspaces", { body: { name } }),

  update: (workspaceId: string, body: CoreSchemas["WorkspaceUpdateRequest"]) =>
    core.patch(WORKSPACE, { ...inWorkspace(workspaceId), body }),

  close: (workspaceId: string) => core.delete(WORKSPACE, inWorkspace(workspaceId)),

  transferOwnership: (workspaceId: string, userId: string) =>
    core.post(`${WORKSPACE}/transfer-ownership`, {
      ...inWorkspace(workspaceId),
      body: { user_id: userId },
    }),

  listMembers: (workspaceId: string) => core.get(`${WORKSPACE}/members`, inWorkspace(workspaceId)),

  changeRole: (workspaceId: string, userId: string, role: AssignableRole) =>
    core.patch(`${WORKSPACE}/members/{user_id}`, {
      path: { workspace_id: workspaceId, user_id: userId },
      body: { role },
    }),

  removeMember: (workspaceId: string, userId: string) =>
    core.delete(`${WORKSPACE}/members/{user_id}`, { path: { workspace_id: workspaceId, user_id: userId } }),

  listInvitations: (workspaceId: string) =>
    core.get(`${WORKSPACE}/invitations`, inWorkspace(workspaceId)),

  invite: (workspaceId: string, body: CoreSchemas["InvitationCreateRequest"]) =>
    core.post(`${WORKSPACE}/invitations`, { ...inWorkspace(workspaceId), body }),

  cancelInvitation: (workspaceId: string, invitationId: string) =>
    core.delete(`${WORKSPACE}/invitations/{invitation_id}`, {
      path: { workspace_id: workspaceId, invitation_id: invitationId },
    }),

  requestPlan: (workspaceId: string, plan: RequestedPlan) =>
    core.post(`${WORKSPACE}/plan-requests`, { ...inWorkspace(workspaceId), body: { plan } }),

  acceptInvitation: (token: string) =>
    core.post("/api/v1/workspace-invitations/{token}/accept", { path: { token } }),

  listCvs: (workspaceId: string) => core.get(`${WORKSPACE}/cvs`, inWorkspace(workspaceId)),

  uploadCv: (workspaceId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return core.post(`${WORKSPACE}/cvs`, { ...inWorkspace(workspaceId), file: form });
  },

  deleteCv: (workspaceId: string, cvId: string) =>
    core.delete(`${WORKSPACE}/cvs/{cv_id}`, { path: { workspace_id: workspaceId, cv_id: cvId } }),
};

export const accountApi = {
  listConsents: () => core.get("/api/v1/user/me/consents"),

  acceptConsent: ({ kind, document_version }: Consent) =>
    core.post("/api/v1/user/me/consents", { body: { kind, document_version } }),

  getSourcePreferences: () => core.get("/api/v1/users/me/source-preferences"),

  saveSourcePreferences: (body: CoreSchemas["SourcePreferences"]) =>
    core.put("/api/v1/users/me/source-preferences", { body }),
};
