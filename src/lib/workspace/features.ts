"use client";

import { useQuery } from "@tanstack/react-query";
import { knowledgeApi } from "@/lib/api/knowledge";
import { hasRoute } from "@/lib/api/missing-route";
import { quizzesApi } from "@/lib/api/quizzes";
import { queryKeys } from "@/lib/query-keys";

export type Features = {
  /** The knowledge profile and the adaptive interview. */
  knowledge: boolean;
  quizzes: boolean;
};

export const NO_FEATURES: Features = { knowledge: false, quizzes: false };

const FEATURES_STALE_MS = 10 * 60_000;

async function findFeatures(workspaceId: string): Promise<Features> {
  const [knowledge, quizzes] = await Promise.all([
    hasRoute(knowledgeApi.getProfile(workspaceId)),
    hasRoute(quizzesApi.getOptions(workspaceId)),
  ]);
  return { knowledge, quizzes };
}

/** The sections that the deployed Backend has. It is the same for every workspace, and no data of one is kept. */
export function useFeatures(workspaceId: string | undefined): Features {
  const { data } = useQuery({
    queryKey: queryKeys.features,
    queryFn: () => findFeatures(workspaceId ?? ""),
    enabled: workspaceId !== undefined,
    staleTime: FEATURES_STALE_MS,
  });
  return data ?? NO_FEATURES;
}
