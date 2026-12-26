import { expect, it } from "vitest";
import type { TopicProgress } from "@/lib/api/interviews";
import { toChartPoints } from "./chart-points";

it("leaves a gap without a verdict and marks a partial report", () => {
  const result = {
    session_id: "s",
    finished_at: "2026-12-01T10:00:00Z",
    level: "middle",
    is_assisted: false,
    is_report_partial: false,
  } as const;
  const topic: TopicProgress = {
    topic_id: "sql",
    template_id: null,
    title: "SQL",
    is_recurring_weakness: false,
    change: "improved",
    results: [
      { ...result, verdict: "weak" },
      { ...result, verdict: "not_assessed" },
      { ...result, verdict: "strong", is_report_partial: true },
    ],
  };
  const points = toChartPoints(topic);
  expect(points.map(({ value }) => value)).toEqual([1, null, 3]);
  expect(points.map(({ isReportPartial }) => isReportPartial)).toEqual([false, false, true]);
});
