import { core, type CoreSchemas } from "./core";

export type Quiz = CoreSchemas["QuizResponse"];
export type QuizSummary = CoreSchemas["QuizSummaryResponse"];
export type QuizQuestion = CoreSchemas["QuestionResponse"];
export type QuizAttempt = CoreSchemas["AttemptResponse"];
export type QuizRequest = CoreSchemas["QuizRequest"];
export type QuizAnswer = CoreSchemas["AnswerRequest"];
export type FlashcardRating = CoreSchemas["FlashcardRating"];
export type WeakTopic = CoreSchemas["WeakTopicResponse"];
export type DueFlashcard = CoreSchemas["DueFlashcardResponse"];

export const FLASHCARD_RATINGS: FlashcardRating[] = ["again", "good", "easy"];
export const QUESTION_COUNTS = [3, 5, 7, 10];
export const MIN_TOPIC_LENGTH = 2;
export const MAX_TOPIC_LENGTH = 200;
export const MAX_QUIZ_ANSWER_LENGTH = 4_000;

const W = "/api/v1/workspaces/{workspace_id}";
const QUIZ = `${W}/quizzes/{quiz_id}` as const;

const quiz = (workspaceId: string, quizId: string) => ({
  path: { workspace_id: workspaceId, quiz_id: quizId },
});

export const quizzesApi = {
  options: (workspaceId: string) =>
    core.get(`${W}/quiz-options`, { path: { workspace_id: workspaceId } }),

  reviews: (workspaceId: string) =>
    core.get(`${W}/quiz-reviews`, { path: { workspace_id: workspaceId } }),

  list: (workspaceId: string, cursor?: string) =>
    core.get(`${W}/quizzes`, {
      path: { workspace_id: workspaceId },
      query: { limit: 20, cursor },
    }),

  create: (workspaceId: string, idempotencyKey: string, body: QuizRequest) =>
    core.post(`${W}/quizzes`, { path: { workspace_id: workspaceId }, idempotencyKey, body }),

  get: (workspaceId: string, quizId: string) => core.get(QUIZ, quiz(workspaceId, quizId)),

  remove: (workspaceId: string, quizId: string) => core.delete(QUIZ, quiz(workspaceId, quizId)),

  answer: (
    workspaceId: string,
    quizId: string,
    questionId: string,
    idempotencyKey: string,
    body: QuizAnswer,
  ) =>
    core.post(`${QUIZ}/questions/{question_id}/attempts`, {
      path: { workspace_id: workspaceId, quiz_id: quizId, question_id: questionId },
      idempotencyKey,
      body,
    }),

  rate: (workspaceId: string, quizId: string, attemptId: string, rating: FlashcardRating) =>
    core.put(`${QUIZ}/attempts/{attempt_id}/rating`, {
      path: { workspace_id: workspaceId, quiz_id: quizId, attempt_id: attemptId },
      body: { rating },
    }),
};
