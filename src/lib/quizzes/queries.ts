"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CoreSchemas } from "@/lib/api/core";
import {
  quizzesApi,
  type FlashcardRating,
  type Quiz,
  type QuizAnswer,
  type QuizQuestion,
  type QuizRequest,
} from "@/lib/api/quizzes";
import { createKeyKeeper } from "@/lib/interview/idempotency";
import { queryKeys } from "@/lib/query-keys";
import { useRefreshLostAccess } from "@/lib/workspace/organization";
import { useWorkspace } from "@/lib/workspace/provider";
import { getLatestAttempt, isQuizPending, replaceQuestion } from "./state";

const QUIZ_POLL_MS = 3_000;
const keys = queryKeys.workspace;

export function useQuizOptions() {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.quizOptions(workspace.id),
    queryFn: () => quizzesApi.getOptions(workspace.id),
    staleTime: 0,
  });
}

export function useQuizReviews() {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.quizReviews(workspace.id),
    queryFn: () => quizzesApi.getReviews(workspace.id),
    staleTime: 0,
  });
}

export function useQuizzes() {
  const { workspace } = useWorkspace();
  return useInfiniteQuery({
    queryKey: keys.quizList(workspace.id),
    queryFn: ({ pageParam }) => quizzesApi.list(workspace.id, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.next_cursor ?? undefined,
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data?.pages.some(({ items }) => items.some(isQuizPending)) ? QUIZ_POLL_MS : false,
  });
}

export function useQuiz(quizId: string) {
  const { workspace } = useWorkspace();
  return useQuery({
    queryKey: keys.quiz(workspace.id, quizId),
    queryFn: () => quizzesApi.get(workspace.id, quizId),
    staleTime: 0,
    refetchInterval: ({ state }) =>
      state.data && isQuizPending(state.data) ? QUIZ_POLL_MS : false,
  });
}

function invalidateQuizzes(queryClient: QueryClient, workspaceId: string): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: keys.quizzes(workspaceId) });
}

export function useCreateQuiz() {
  const { workspace, paths } = useWorkspace();
  const router = useRouter();
  const queryClient = useQueryClient();
  const refreshLostAccess = useRefreshLostAccess();
  const [keyFor] = useState(createKeyKeeper);

  // The limit changes with every quiz, and a refusal can mean that it is out of date.
  const refresh = () => {
    void invalidateQuizzes(queryClient, workspace.id);
    void queryClient.invalidateQueries({ queryKey: keys.entitlements(workspace.id) });
  };
  return useMutation({
    mutationFn: (body: QuizRequest) => quizzesApi.create(workspace.id, keyFor(body), body),
    onSuccess: (quiz) => {
      queryClient.setQueryData(keys.quiz(workspace.id, quiz.id), quiz);
      refresh();
      router.push(paths.quiz(quiz.id));
    },
    onError: (error) => {
      refreshLostAccess(error);
      refresh();
    },
  });
}

/** The quiz itself stays in the cache, because its screen is still open and would ask for it again. */
export function useDeleteQuiz(quizId: string) {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => quizzesApi.remove(workspace.id, quizId),
    onSuccess: () => {
      for (const queryKey of [keys.quizList(workspace.id), keys.quizReviews(workspace.id)]) {
        void queryClient.invalidateQueries({ queryKey });
      }
    },
  });
}

function useApplyAnswered() {
  const { workspace } = useWorkspace();
  const queryClient = useQueryClient();
  return {
    onSuccess: ({ question }: CoreSchemas["AnsweredResponse"]) => {
      queryClient.setQueryData<Quiz>(
        keys.quiz(workspace.id, question.quiz_id),
        (quiz) => quiz && replaceQuestion(quiz, question),
      );
    },
    // The result of the quiz comes only with the whole quiz. An error can mean an answer from another tab.
    onSettled: () => void invalidateQuizzes(queryClient, workspace.id),
  };
}

export function useAnswerQuestion(question: QuizQuestion) {
  const { workspace } = useWorkspace();
  const [keyFor] = useState(createKeyKeeper);
  return useMutation({
    mutationFn: (body: QuizAnswer) =>
      quizzesApi.answer(
        workspace.id,
        question.quiz_id,
        question.id,
        // The same words after a failed check, or on another day, are a new answer.
        keyFor([question.id, question.attempts.length, body]),
        body,
      ),
    ...useApplyAnswered(),
  });
}

export function useRateFlashcard(question: QuizQuestion) {
  const { workspace } = useWorkspace();
  return useMutation({
    mutationFn: (rating: FlashcardRating) =>
      quizzesApi.rate(workspace.id, question.quiz_id, getLatestAttempt(question)?.id ?? "", rating),
    ...useApplyAnswered(),
  });
}
