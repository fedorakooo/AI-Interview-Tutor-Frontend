import { core, type CoreSchemas } from "./core";

export type Interview = CoreSchemas["InterviewResponse"];
export type InterviewLevel = CoreSchemas["InterviewLevel"];
export type InterviewLanguage = CoreSchemas["InterviewLanguage"];
export type CatalogueTemplate = CoreSchemas["CatalogueTemplateResponse"];
export type InterviewDraft = CoreSchemas["InterviewDraftResponse"];
export type Report = CoreSchemas["ReportResponse"];
export type ReportTopic = CoreSchemas["ReportTopicResponse"];
export type Verdict = CoreSchemas["Verdict"];
export type TopicProgress = CoreSchemas["TopicProgressResponse"];
export type SourceFormat = CoreSchemas["SourceFormat"];

export const LEVELS: InterviewLevel[] = ["junior", "middle", "senior"];
export const INTERVIEW_LANGUAGES: InterviewLanguage[] = ["en", "ru"];
export const SOURCE_FORMATS: SourceFormat[] = [
  "book",
  "article",
  "documentation",
];
export const MAX_JOB_TEXT_LENGTH = 20_000;

const W = "/api/v1/workspaces/{workspace_id}";
const SESSION = `${W}/interview-sessions/{session_id}` as const;

const session = (workspaceId: string, sessionId: string) => ({
  path: { workspace_id: workspaceId, session_id: sessionId },
});

export const interviewsApi = {
  catalogue: (workspaceId: string, language: InterviewLanguage) =>
    core.get(`${W}/training-catalogue`, {
      path: { workspace_id: workspaceId },
      query: { language },
    }),

  create: (
    workspaceId: string,
    idempotencyKey: string,
    body: CoreSchemas["SessionRequest"],
  ) =>
    core.post(`${W}/interview-sessions`, {
      path: { workspace_id: workspaceId },
      idempotencyKey,
      body,
    }),

  createDraft: (
    workspaceId: string,
    body: CoreSchemas["InterviewDraftRequest"],
  ) =>
    core.post(`${W}/interview-drafts`, {
      path: { workspace_id: workspaceId },
      body,
    }),

  createFromDraft: (
    workspaceId: string,
    draftId: string,
    idempotencyKey: string,
    body: CoreSchemas["SessionFromDraftRequest"],
  ) =>
    core.post(`${W}/interview-drafts/{draft_id}/interview-session`, {
      path: { workspace_id: workspaceId, draft_id: draftId },
      idempotencyKey,
      body,
    }),

  list: (workspaceId: string, cursor?: string) =>
    core.get(`${W}/interview-sessions`, {
      path: { workspace_id: workspaceId },
      query: { limit: 20, cursor },
    }),

  get: (workspaceId: string, sessionId: string) =>
    core.get(SESSION, session(workspaceId, sessionId)),

  remove: (workspaceId: string, sessionId: string) =>
    core.delete(SESSION, session(workspaceId, sessionId)),

  createConnectionToken: (workspaceId: string, sessionId: string) =>
    core.post(`${SESSION}/connection-token`, session(workspaceId, sessionId)),

  report: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/report`, session(workspaceId, sessionId)),

  transcript: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/transcript`, session(workspaceId, sessionId)),

  sources: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/sources`, session(workspaceId, sessionId)),

  feedback: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/report-feedback`, session(workspaceId, sessionId)),

  sendFeedback: (
    workspaceId: string,
    sessionId: string,
    body: CoreSchemas["FeedbackRequest"],
  ) =>
    core.put(`${SESSION}/report-feedback`, {
      ...session(workspaceId, sessionId),
      body,
    }),

  progress: (workspaceId: string) =>
    core.get(`${W}/training-progress`, { path: { workspace_id: workspaceId } }),
};
