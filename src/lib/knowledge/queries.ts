"use client";

import { useQuery } from "@tanstack/react-query";
import { knowledgeApi } from "@/lib/api/knowledge";
import { queryKeys } from "@/lib/query-keys";
import { useFeatures } from "@/lib/workspace/features";
import { useWorkspace } from "@/lib/workspace/provider";

const keys = queryKeys.workspace;

export function useKnowledgeProfile() {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.knowledge(workspace.id),
    queryFn: () => knowledgeApi.getProfile(workspace.id),
    staleTime: 0,
  });
}

export function useAdaptiveInterview(enabled = true) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.adaptiveInterview(workspace.id),
    queryFn: () => knowledgeApi.getAdaptiveInterview(workspace.id),
    enabled,
    staleTime: 0,
  });
}

/** Why the topics of an adaptive interview were chosen. It is empty for every other interview. */
export function useTopicReasons(sessionId: string) {
  const { workspace } = useWorkspace();
  const { knowledge } = useFeatures(workspace.id);
  return useQuery({
    queryKey: keys.topicReasons(workspace.id, sessionId),
    queryFn: () => knowledgeApi.getTopicReasons(workspace.id, sessionId),
    enabled: knowledge,
    staleTime: Infinity,
  });
}
