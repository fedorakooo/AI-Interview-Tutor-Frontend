import { core, inWorkspace, WORKSPACE, type CoreSchemas } from "./core";

export type Skill = CoreSchemas["SkillResponse"];
export type SkillEvidence = CoreSchemas["SkillEvidenceResponse"];
export type Gap = CoreSchemas["Gap"];
export type AdaptiveRefusal = CoreSchemas["Refusal"];
export type TopicReason = CoreSchemas["TopicReason"];
export type ChosenTopicReason = CoreSchemas["ChosenTopicReason"];

export const knowledgeApi = {
  getProfile: (workspaceId: string) =>
    core.get(`${WORKSPACE}/knowledge-profile`, inWorkspace(workspaceId)),

  getAdaptiveInterview: (workspaceId: string) =>
    core.get(`${WORKSPACE}/adaptive-interview`, inWorkspace(workspaceId)),

  createAdaptiveInterview: (
    workspaceId: string,
    { level, language }: CoreSchemas["AdaptiveInterviewRequest"],
  ) =>
    core.post(`${WORKSPACE}/adaptive-interview`, {
      ...inWorkspace(workspaceId),
      body: { level, language },
    }),

  getTopicReasons: (workspaceId: string, sessionId: string) =>
    core.get(`${WORKSPACE}/interview-sessions/{session_id}/topic-reasons`, {
      path: { workspace_id: workspaceId, session_id: sessionId },
    }),
};
