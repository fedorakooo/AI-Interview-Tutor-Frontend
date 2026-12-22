import { core, type CoreSchemas } from "./core";

export type Cv = CoreSchemas["CvResponse"];
export type Consent = CoreSchemas["ConsentResponse"];
export type Entitlements = CoreSchemas["EntitlementsResponse"];

export const MAX_CV_BYTES = 10 * 1024 * 1024;

const W = "/api/v1/workspaces/{workspace_id}";

export const workspacesApi = {
  list: () => core.get("/api/v1/workspaces"),

  entitlements: (workspaceId: string) =>
    core.get(`${W}/billing/entitlements`, { path: { workspace_id: workspaceId } }),

  requestPro: (workspaceId: string) =>
    core.post(`${W}/plan-requests`, { path: { workspace_id: workspaceId }, body: { plan: "pro" } }),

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
