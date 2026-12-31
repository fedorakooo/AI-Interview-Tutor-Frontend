import type { Quiz, QuizAttempt, QuizQuestion, QuizSummary } from "@/lib/api/quizzes";

export type QuestionState = "open" | "checking" | "rating" | "correct" | "wrong" | "unchecked";

export function getLatestAttempt({ attempts }: QuizQuestion): QuizAttempt | undefined {
  return attempts.at(-1);
}

/** The state for the list of the questions. Like in the result, only the first graded answer counts. */
export function getQuestionState(question: QuizQuestion): QuestionState {
  const latest = getLatestAttempt(question);
  if (latest?.status === "checking") return "checking";
  if (latest?.status === "awaiting_rating") return "rating";
  const graded = question.attempts.find((attempt) => attempt.is_correct !== null);
  if (graded) return graded.is_correct ? "correct" : "wrong";
  return question.can_answer ? "open" : "unchecked";
}

/** The server still works on the questions or on an answer. */
export function isQuizPending(quiz: Quiz | QuizSummary): boolean {
  if (quiz.status === "generating") return true;
  return "questions" in quiz && quiz.questions.some((item) => getQuestionState(item) === "checking");
}

/** The index of the next question that waits for the person, looking from the given one and then from the start. */
export function findNextQuestion(questions: QuizQuestion[], after = -1): number | null {
  const isWaiting = (question: QuizQuestion) => ["open", "rating"].includes(getQuestionState(question));
  const later = questions.findIndex((question, index) => index > after && isWaiting(question));
  if (later >= 0) return later;
  const earlier = questions.findIndex((question, index) => index !== after && isWaiting(question));
  return earlier >= 0 ? earlier : null;
}

export function replaceQuestion(quiz: Quiz, question: QuizQuestion): Quiz {
  return {
    ...quiz,
    questions: quiz.questions.map((item) => (item.id === question.id ? question : item)),
  };
}
