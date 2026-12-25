import { core, type CoreSchemas } from "./core";

export type Skill = CoreSchemas["SkillResponse"];
export type SkillEvidence = CoreSchemas["SkillEvidenceResponse"];
export type Gap = CoreSchemas["Gap"];
export type AdaptiveRefusal = CoreSchemas["Refusal"];
export type TopicReason = CoreSchemas["TopicReason"];
export type ChosenTopicReason = CoreSchemas["ChosenTopicReason"];

const W = "/api/v1/workspaces/{workspace_id}";

export const knowledgeApi = {
  profile: (workspaceId: string) =>
    core.get(`${W}/knowledge-profile`, { path: { workspace_id: workspaceId } }),

  adaptiveInterview: (workspaceId: string) =>
    core.get(`${W}/adaptive-interview`, { path: { workspace_id: workspaceId } }),

  createAdaptiveInterview: (
    workspaceId: string,
    { level, language }: CoreSchemas["AdaptiveInterviewRequest"],
  ) =>
    core.post(`${W}/adaptive-interview`, {
      path: { workspace_id: workspaceId },
      body: { level, language },
    }),

  topicReasons: (workspaceId: string, sessionId: string) =>
    core.get(`${W}/interview-sessions/{session_id}/topic-reasons`, {
      path: { workspace_id: workspaceId, session_id: sessionId },
    }),
};
