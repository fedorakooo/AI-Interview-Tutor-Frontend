import { screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { renderInWorkspace } from "@/test/workspace";
import { ProgressScreen } from "./progress-screen";

vi.mock("next/dynamic", () => ({ default: () => () => <div /> }));
afterEach(() => vi.unstubAllGlobals());

const result = (id: string, verdict: string, isPartial: boolean) => ({
  session_id: id,
  finished_at: "2026-12-01T10:00:00Z",
  level: "middle",
  verdict,
  is_assisted: false,
  is_report_partial: isPartial,
});

it.each([
  {
    verdict: "weak",
    text: /1 of 3\. The chart shows them as hollow points\.$/,
  },
  { verdict: "not_assessed", text: /1 of 3\.$/ },
])(
  "promises a hollow point only for a partial result with a verdict: $verdict",
  async ({ verdict, text }) => {
    const topic = {
      topic_id: "sql",
      template_id: null,
      title: "SQL",
      is_recurring_weakness: false,
      change: "improved",
      results: [
        result("a", "adequate", false),
        result("b", verdict, true),
        result("c", "strong", false),
      ],
    };
    renderInWorkspace(<ProgressScreen />, {
      routes: (request) =>
        request.startsWith("GET /training-progress")
          ? { topics: [topic] }
          : null,
    });
    expect(
      await screen.findByText(/Results from partial reports/),
    ).toHaveTextContent(text);
  },
);
