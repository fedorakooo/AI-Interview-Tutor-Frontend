import { fireEvent, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderInWorkspace } from "@/test/workspace";
import { AdaptiveSetup } from "./adaptive-setup";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
afterEach(() => vi.unstubAllGlobals());

const topics = [
  { skill_key: "sql", name: "SQL", reason: "weak", level: "weak", score: 30, checked_at: "2026-12-01T10:00:00Z" },
  { skill_key: "ci", name: "CI", reason: "not_assessed", level: "not_assessed", score: null, checked_at: null },
];

function show(answer: unknown) {
  const onOrdinaryTraining = vi.fn();
  renderInWorkspace(
    <AdaptiveSetup
      options={{ level: "middle", language: "en" }}
      onOptionsChange={vi.fn()}
      onOrdinaryTraining={onOrdinaryTraining}
    />,
    { routes: (request) => (request === "GET /adaptive-interview" ? answer : null) },
  );
  return onOrdinaryTraining;
}

it("tells why every topic was chosen", async () => {
  show({ is_available: true, refusal: null, topics });
  expect(await screen.findByText(/weak: 30 out of 100, Dec 1, 2026/)).toBeInTheDocument();
  expect(screen.getByText(/was not assessed/)).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Prepare the interview" })).toBeEnabled();
});

it.each([
  ["not_enough_data", "There is not enough data yet"],
  ["no_gaps", "There are no gaps to work on"],
])("offers an ordinary training for %s", async (refusal, title) => {
  const onOrdinaryTraining = show({ is_available: false, refusal, topics: [] });
  expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Choose an ordinary training" }));
  expect(onOrdinaryTraining).toHaveBeenCalled();
});
