import { core, type CoreSchemas } from "./core";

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

const W = "/api/v1/workspaces/{workspace_id}";

export const workspacesApi = {
  list: () => core.get("/api/v1/workspaces"),

  entitlements: async (workspaceId: string): Promise<Entitlements> => {
    const found: AnyEntitlements = await core.get(`${W}/billing/entitlements`, {
      path: { workspace_id: workspaceId },
    });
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
    core.patch(W, { path: { workspace_id: workspaceId }, body }),

  close: (workspaceId: string) => core.delete(W, { path: { workspace_id: workspaceId } }),

  transferOwnership: (workspaceId: string, userId: string) =>
    core.post(`${W}/transfer-ownership`, {
      path: { workspace_id: workspaceId },
      body: { user_id: userId },
    }),

  members: (workspaceId: string) => core.get(`${W}/members`, { path: { workspace_id: workspaceId } }),

  changeRole: (workspaceId: string, userId: string, role: AssignableRole) =>
    core.patch(`${W}/members/{user_id}`, {
      path: { workspace_id: workspaceId, user_id: userId },
      body: { role },
    }),

  removeMember: (workspaceId: string, userId: string) =>
    core.delete(`${W}/members/{user_id}`, { path: { workspace_id: workspaceId, user_id: userId } }),

  invitations: (workspaceId: string) =>
    core.get(`${W}/invitations`, { path: { workspace_id: workspaceId } }),

  invite: (workspaceId: string, body: CoreSchemas["InvitationCreateRequest"]) =>
    core.post(`${W}/invitations`, { path: { workspace_id: workspaceId }, body }),

  cancelInvitation: (workspaceId: string, invitationId: string) =>
    core.delete(`${W}/invitations/{invitation_id}`, {
      path: { workspace_id: workspaceId, invitation_id: invitationId },
    }),

  requestPlan: (workspaceId: string, plan: RequestedPlan) =>
    core.post(`${W}/plan-requests`, { path: { workspace_id: workspaceId }, body: { plan } }),

  acceptInvitation: (token: string) =>
    core.post("/api/v1/workspace-invitations/{token}/accept", { path: { token } }),

  cvs: (workspaceId: string) => core.get(`${W}/cvs`, { path: { workspace_id: workspaceId } }),

  uploadCv: (workspaceId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return core.post(`${W}/cvs`, { path: { workspace_id: workspaceId }, file: form });
  },

  deleteCv: (workspaceId: string, cvId: string) =>
    core.delete(`${W}/cvs/{cv_id}`, { path: { workspace_id: workspaceId, cv_id: cvId } }),
};

export const accountApi = {
  consents: () => core.get("/api/v1/user/me/consents"),

  acceptConsent: ({ kind, document_version }: Consent) =>
    core.post("/api/v1/user/me/consents", { body: { kind, document_version } }),

  sourcePreferences: () => core.get("/api/v1/users/me/source-preferences"),

  saveSourcePreferences: (body: CoreSchemas["SourcePreferences"]) =>
    core.put("/api/v1/users/me/source-preferences", { body }),
};
