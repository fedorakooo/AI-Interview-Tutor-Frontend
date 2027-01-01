import { describe, expect, it } from "vitest";
import type { Quiz, QuizAttempt, QuizQuestion } from "@/lib/api/quizzes";
import { findNextQuestion, getQuestionState, isQuizPending } from "./state";

const attempt = (changes: Partial<QuizAttempt>): QuizAttempt => ({
  id: "attempt",
  status: "graded",
  choice_ids: [],
  text: null,
  rating: null,
  score: null,
  is_correct: null,
  feedback: null,
  missed_points: [],
  created_at: "",
  ...changes,
});
const question = (canAnswer: boolean, ...attempts: QuizAttempt[]): QuizQuestion => ({
  id: "question",
  quiz_id: "quiz",
  position: 1,
  type: "open_question",
  prompt: "",
  choices: [],
  can_answer: canAnswer,
  review_at: null,
  solution: null,
  attempts,
});
const right = attempt({ is_correct: true });
const wrong = attempt({ is_correct: false });
const failed = attempt({ status: "failed" });
const checking = attempt({ status: "checking" });
const unrated = attempt({ status: "awaiting_rating" });

describe("questionState", () => {
  it.each([
    ["no answer", question(true), "open"],
    ["an answer on the way", question(false, checking), "checking"],
    ["a card without a rating", question(false, unrated), "rating"],
    ["a failed check that can be repeated", question(true, failed), "open"],
    ["a check that was given up", question(false, failed, failed, failed), "unchecked"],
    ["a card that improved later", question(false, wrong, right), "wrong"],
    ["a repeated card without a rating", question(false, right, unrated), "rating"],
  ])("reads %s", (_name, item, expected) => {
    expect(getQuestionState(item)).toBe(expected);
  });
});

describe("nextQuestion", () => {
  const done = question(false, right);
  const open = question(true);

  it("goes on and then returns to the skipped ones", () => {
    expect(findNextQuestion([open, done, done, open], 1)).toBe(3);
    expect(findNextQuestion([open, done, done], 1)).toBe(0);
  });

  it("never offers the same question again", () => {
    expect(findNextQuestion([done, open], 1)).toBeNull();
    expect(findNextQuestion([done, question(false, checking)])).toBeNull();
  });
});

it("asks the server again only while it works", () => {
  const quiz = { status: "ready", questions: [question(true)] } as Quiz;
  expect(isQuizPending({ ...quiz, status: "generating" })).toBe(true);
  expect(isQuizPending({ ...quiz, questions: [question(false, checking)] })).toBe(true);
  expect(isQuizPending(quiz)).toBe(false);
  expect(isQuizPending({ ...quiz, status: "failed", questions: [] })).toBe(false);
});
