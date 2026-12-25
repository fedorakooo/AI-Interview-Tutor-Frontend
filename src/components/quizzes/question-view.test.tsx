import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { QuizAttempt, QuizQuestion } from "@/lib/api/quizzes";
import { renderInWorkspace } from "@/test/workspace";
import { QuestionView } from "./question-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => vi.unstubAllGlobals());

const base: QuizQuestion = {
  id: "q",
  quiz_id: "quiz",
  position: 1,
  type: "single_choice",
  prompt: "What is an index?",
  choices: [
    { id: "a", text: "A structure" },
    { id: "b", text: "A table" },
  ],
  can_answer: true,
  review_at: null,
  solution: null,
  attempts: [],
};
const attempt: QuizAttempt = {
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
};
const solution = { correct_choice_ids: [], reference_answer: null, explanation: null };
const text = { type: "open_question" as const, choices: [] };

function show(changes: Partial<QuizQuestion>) {
  const question = { ...base, ...changes };
  const bodies: unknown[] = [];
  const { requests } = renderInWorkspace(<QuestionView question={question} title="Question 1" />, {
    routes: (_request, body) => {
      bodies.push(body);
      return { question };
    },
  });
  return { requests, bodies };
}

describe("an answer", () => {
  it("to one choice", async () => {
    const { requests, bodies } = show({});
    expect(screen.getByRole("button", { name: "Send the answer" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "A table" }));
    fireEvent.click(screen.getByRole("button", { name: "Send the answer" }));
    await waitFor(() => expect(bodies).toEqual([{ choice_ids: ["b"] }]));
    expect(requests).toEqual(["POST /quizzes/quiz/questions/q/attempts"]);
  });

  it("to several choices keeps the order of the question", async () => {
    const { bodies } = show({ type: "multiple_choice" });
    fireEvent.click(screen.getByRole("checkbox", { name: "A table" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "A structure" }));
    fireEvent.click(screen.getByRole("button", { name: "Send the answer" }));
    await waitFor(() => expect(bodies).toEqual([{ choice_ids: ["a", "b"] }]));
  });

  it("to an open question is written again after a failed check", async () => {
    const { bodies } = show({
      ...text,
      attempts: [{ ...attempt, status: "failed", text: "It is sorted" }],
    });
    expect(screen.getByText(/The check did not work/)).toBeInTheDocument();
    expect(screen.getByLabelText("Your answer")).toHaveValue("It is sorted");
    fireEvent.click(screen.getByRole("button", { name: "Send the answer" }));
    await waitFor(() => expect(bodies).toEqual([{ text: "It is sorted" }]));
  });

  it("to a card can be empty", async () => {
    const { bodies } = show({ ...text, type: "flashcard" });
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    await waitFor(() => expect(bodies).toEqual([{}]));
  });
});

describe("a result", () => {
  it("shows the choice and the right one", () => {
    show({
      can_answer: false,
      solution: { ...solution, correct_choice_ids: ["a"], explanation: "It helps to search." },
      attempts: [{ ...attempt, choice_ids: ["b"], is_correct: false, score: 0 }],
    });
    expect(screen.getByText("Your choice").closest("li")).toHaveTextContent("A table");
    expect(screen.getByText("Right").closest("li")).toHaveTextContent("A structure");
    expect(screen.getByText("It helps to search.")).toBeInTheDocument();
  });

  it("of an open question shows the points and what was missing", () => {
    show({
      ...text,
      can_answer: false,
      solution: { ...solution, reference_answer: "Writes are slower." },
      attempts: [{ ...attempt, text: "Disk", score: 5, is_correct: false, missed_points: ["Writes"] }],
    });
    expect(screen.getByText("5 out of 10")).toBeInTheDocument();
    expect(screen.getByText("Writes")).toBeInTheDocument();
    expect(screen.getByText("Writes are slower.")).toBeInTheDocument();
  });

  it("of a card is given by the person", async () => {
    const { requests, bodies } = show({
      ...text,
      type: "flashcard",
      can_answer: false,
      solution: { ...solution, reference_answer: "The back" },
      attempts: [{ ...attempt, status: "awaiting_rating" }],
    });
    expect(screen.getByText("The back")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "I remembered" }));
    await waitFor(() => expect(bodies).toEqual([{ rating: "good" }]));
    expect(requests).toEqual(["PUT /quizzes/quiz/attempts/attempt/rating"]);
  });
});
