import type { Quiz, QuizAttempt, QuizQuestion, QuizSummary } from "@/lib/api/quizzes";

export type QuestionState = "open" | "checking" | "rating" | "correct" | "wrong" | "unchecked";

export function latestAttempt({ attempts }: QuizQuestion): QuizAttempt | undefined {
  return attempts.at(-1);
}

/** The state for the list of the questions. Like in the result, only the first graded answer counts. */
export function questionState(question: QuizQuestion): QuestionState {
  const latest = latestAttempt(question);
  if (latest?.status === "checking") return "checking";
  if (latest?.status === "awaiting_rating") return "rating";
  const graded = question.attempts.find((attempt) => attempt.is_correct !== null);
  if (graded) return graded.is_correct ? "correct" : "wrong";
  return question.can_answer ? "open" : "unchecked";
}

/** The server still works on the questions or on an answer. */
export function isQuizPending(quiz: Quiz | QuizSummary): boolean {
  if (quiz.status === "generating") return true;
  return "questions" in quiz && quiz.questions.some((item) => questionState(item) === "checking");
}

/** The index of the next question that waits for the person, looking from the given one and then from the start. */
export function nextQuestion(questions: QuizQuestion[], after = -1): number | null {
  const waits = (question: QuizQuestion) => ["open", "rating"].includes(questionState(question));
  const later = questions.findIndex((question, index) => index > after && waits(question));
  if (later >= 0) return later;
  const earlier = questions.findIndex((question, index) => index !== after && waits(question));
  return earlier >= 0 ? earlier : null;
}

export function replaceQuestion(quiz: Quiz, question: QuizQuestion): Quiz {
  return {
    ...quiz,
    questions: quiz.questions.map((item) => (item.id === question.id ? question : item)),
  };
}
