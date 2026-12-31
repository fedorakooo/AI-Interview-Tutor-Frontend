"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { AppError } from "@/lib/api/client";
import type { CoreSchemas } from "@/lib/api/core";
import { interviewsApi, type InterviewLanguage } from "@/lib/api/interviews";
import {
  accountApi,
  workspacesApi,
  type Entitlements,
  type RequestedPlan,
} from "@/lib/api/workspaces";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { isInterviewOpen, isReportPending } from "@/lib/interview/status";
import { queryKeys } from "@/lib/query-keys";
import { useRefreshLostAccess } from "./organization";
import { getWorkspacePermissions, type Workspace } from "./permissions";
import { useWorkspace } from "./provider";

const CV_POLL_MS = 3_000;
const REPORT_POLL_MS = 4_000;
const PAYMENT_POLL_MS = 3_000;

const keys = queryKeys.workspace;

export function useWorkspaces() {
  return useQuery({
    queryKey: queryKeys.workspaces,
    queryFn: workspacesApi.list,
  });
}

/** `until` keeps reading while the entitlements do not show an expected change yet. */
export function useEntitlements({
  until = null,
}: { until?: ((entitlements: Entitlements) => boolean) | null } = {}) {
  const { workspace, permissions } = useWorkspace();
  return useQuery({
    queryKey: keys.entitlements(workspace.id),
    queryFn: () => workspacesApi.getEntitlements(workspace.id),
    enabled: permissions.canViewBilling,
    staleTime: 0,
    refetchInterval: ({ state }) =>
      until && !(state.data && until(state.data)) ? PAYMENT_POLL_MS : false,
  });
}

/** The name of the page about the plan. Null while it is unknown whether this installation has plans at all. */
export function usePlanLabel(workspace: Workspace | undefined): TranslationKey | null {
  const canView = !!workspace && getWorkspacePermissions(workspace).canViewBilling;
  const { data, isError } = useQuery({
    queryKey: keys.entitlements(workspace?.id ?? ""),
    queryFn: () => workspacesApi.getEntitlements(workspace?.id ?? ""),
    enabled: canView,
    staleTime: Infinity,
  });
  if (!data) return isError ? "nav.plan" : null;
  return data.is_unlimited ? "usage.title" : "nav.plan";
}

export function useRequestPlan(plan: RequestedPlan) {
  const { workspace } = useWorkspace();
  return useMutation({
    mutationFn: () => workspacesApi.requestPlan(workspace.id, plan),
    onError: useRefreshLostAccess(),
  });
}

export function useCatalogue(language: InterviewLanguage) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.catalogue(workspace.id, language),
    queryFn: () => interviewsApi.getCatalogue(workspace.id, language),
  });
}

export function useCvs() {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.cvs(workspace.id),
    queryFn: () => workspacesApi.listCvs(workspace.id),
    refetchInterval: ({ state }) =>
      state.data?.some((cv) => cv.status === "pending") ? CV_POLL_MS : false,
  });
}

export function useUploadCv() {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => workspacesApi.uploadCv(workspace.id, file),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: keys.cvs(workspace.id) }),
  });
}

export function useDeleteCv() {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (cvId: string) => workspacesApi.deleteCv(workspace.id, cvId),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: keys.cvs(workspace.id) }),
  });
}

export function useCvConsent() {
  return useQuery({
    queryKey: queryKeys.user.consents,
    queryFn: accountApi.listConsents,
    select: (consents) =>
      consents.find(({ kind }) => kind === "cv_ai_provider"),
  });
}

export function useAcceptConsent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: accountApi.acceptConsent,
    // An outdated version is answered with an error, and the refresh brings the current one.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.user.consents }),
  });
}

export function useInterviews() {
  const { workspace } = useWorkspace();
  return useInfiniteQuery({
    queryKey: keys.interviewList(workspace.id),
    queryFn: ({ pageParam }) => interviewsApi.list(workspace.id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    staleTime: 0,
  });
}

export function useInterview(
  sessionId: string,
  options: { isWaiting?: boolean } = {},
) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.interview(workspace.id, sessionId),
    queryFn: () => interviewsApi.get(workspace.id, sessionId),
    staleTime: 0,
    refetchInterval: ({ state }) => {
      if (!options.isWaiting || !state.data) return false;
      const isUnfinished =
        isInterviewOpen(state.data) || isReportPending(state.data);
      return isUnfinished ? REPORT_POLL_MS : false;
    },
  });
}

/** The keys of the interview itself stay, because its screen is still open and would ask for it again. */
export function useDeleteInterview(sessionId: string) {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => interviewsApi.remove(workspace.id, sessionId),
    onSuccess: () => {
      for (const queryKey of [
        keys.interviewList(workspace.id),
        keys.progress(workspace.id),
      ]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

export function useReport(
  sessionId: string,
  state: CoreSchemas["AssessmentStatus"] | undefined,
) {
  const { workspace } = useWorkspace();
  return useQuery({
    // The texts come after the scores, so every status has a report of its own.
    queryKey: [...keys.report(workspace.id, sessionId), state],
    queryFn: () => interviewsApi.getReport(workspace.id, sessionId),
    enabled: state !== undefined && state !== "collecting",
    placeholderData: (previous) => previous,
  });
}

export function useTranscript(sessionId: string) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.transcript(workspace.id, sessionId),
    queryFn: () => interviewsApi.getTranscript(workspace.id, sessionId),
  });
}

export function useSources(sessionId: string) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.sources(workspace.id, sessionId),
    queryFn: () => interviewsApi.getSources(workspace.id, sessionId),
    // The links of a close topic can appear a little later than the report.
    refetchInterval: ({ state }) => {
      const isIncomplete = state.data?.topics.some(
        ({ sources }) => sources.length === 0,
      );
      return isIncomplete && state.dataUpdateCount < 6 ? 5_000 : false;
    },
  });
}

export function useSourcePreferences() {
  return useQuery({
    queryKey: queryKeys.user.sourcePreferences,
    queryFn: accountApi.getSourcePreferences,
  });
}

export function useSaveSourcePreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: accountApi.saveSourcePreferences,
    onSuccess: (saved) => {
      queryClient.setQueryData(queryKeys.user.sourcePreferences, saved);
      return queryClient.invalidateQueries({
        predicate: ({ queryKey }) => queryKey.at(-1) === "sources",
      });
    },
  });
}

export function useFeedback(sessionId: string) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.feedback(workspace.id, sessionId),
    queryFn: async () => {
      try {
        return await interviewsApi.getFeedback(workspace.id, sessionId);
      } catch (error) {
        if (
          error instanceof AppError &&
          error.errorCode === "REPORT_FEEDBACK_NOT_FOUND"
        )
          return null;
        throw error;
      }
    },
  });
}

export function useSendFeedback(sessionId: string) {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: CoreSchemas["FeedbackRequest"]) =>
      interviewsApi.sendFeedback(workspace.id, sessionId, body),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: keys.feedback(workspace.id, sessionId),
      }),
  });
}

export function useTrainingProgress() {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.progress(workspace.id),
    queryFn: () => interviewsApi.getProgress(workspace.id),
    staleTime: 0,
  });
}

/** After an interview starts or ends, its state, the history, the usage and the progress are out of date. */
export function invalidateInterviews(
  queryClient: QueryClient,
  workspaceId: string,
): Promise<void[]> {
  return Promise.all(
    [
      keys.interviews(workspaceId),
      keys.entitlements(workspaceId),
      keys.progress(workspaceId),
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
}
