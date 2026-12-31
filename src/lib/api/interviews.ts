import { core, inWorkspace, WORKSPACE, type CoreSchemas } from "./core";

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

const SESSION = `${WORKSPACE}/interview-sessions/{session_id}` as const;

const inSession = (workspaceId: string, sessionId: string) => ({
  path: { workspace_id: workspaceId, session_id: sessionId },
});

export const interviewsApi = {
  getCatalogue: (workspaceId: string, language: InterviewLanguage) =>
    core.get(`${WORKSPACE}/training-catalogue`, {
      ...inWorkspace(workspaceId),
      query: { language },
    }),

  create: (
    workspaceId: string,
    idempotencyKey: string,
    body: CoreSchemas["SessionRequest"],
  ) =>
    core.post(`${WORKSPACE}/interview-sessions`, {
      ...inWorkspace(workspaceId),
      idempotencyKey,
      body,
    }),

  createDraft: (
    workspaceId: string,
    body: CoreSchemas["InterviewDraftRequest"],
  ) =>
    core.post(`${WORKSPACE}/interview-drafts`, {
      ...inWorkspace(workspaceId),
      body,
    }),

  createFromDraft: (
    workspaceId: string,
    draftId: string,
    idempotencyKey: string,
    body: CoreSchemas["SessionFromDraftRequest"],
  ) =>
    core.post(`${WORKSPACE}/interview-drafts/{draft_id}/interview-session`, {
      path: { workspace_id: workspaceId, draft_id: draftId },
      idempotencyKey,
      body,
    }),

  list: (workspaceId: string, cursor?: string) =>
    core.get(`${WORKSPACE}/interview-sessions`, {
      ...inWorkspace(workspaceId),
      query: { limit: 20, cursor },
    }),

  get: (workspaceId: string, sessionId: string) =>
    core.get(SESSION, inSession(workspaceId, sessionId)),

  remove: (workspaceId: string, sessionId: string) =>
    core.delete(SESSION, inSession(workspaceId, sessionId)),

  createConnectionToken: (workspaceId: string, sessionId: string) =>
    core.post(`${SESSION}/connection-token`, inSession(workspaceId, sessionId)),

  getReport: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/report`, inSession(workspaceId, sessionId)),

  getTranscript: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/transcript`, inSession(workspaceId, sessionId)),

  getSources: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/sources`, inSession(workspaceId, sessionId)),

  getFeedback: (workspaceId: string, sessionId: string) =>
    core.get(`${SESSION}/report-feedback`, inSession(workspaceId, sessionId)),

  sendFeedback: (
    workspaceId: string,
    sessionId: string,
    body: CoreSchemas["FeedbackRequest"],
  ) =>
    core.put(`${SESSION}/report-feedback`, {
      ...inSession(workspaceId, sessionId),
      body,
    }),

  getProgress: (workspaceId: string) =>
    core.get(`${WORKSPACE}/training-progress`, inWorkspace(workspaceId)),
};
