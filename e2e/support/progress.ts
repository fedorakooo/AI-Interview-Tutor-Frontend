import type { components } from "../../src/lib/contracts/platform-core";

type Schemas = components["schemas"];
type Topic = Schemas["TrainingProgressResponse"]["topics"][number];
type Result = Topic["results"][number];

export function createResult(sessionId: string, day: number, changes: Partial<Result> = {}): Result {
  return {
    session_id: sessionId,
    finished_at: `2026-12-${String(day).padStart(2, "0")}T10:00:00Z`,
    level: "middle",
    verdict: "weak",
    is_assisted: false,
    is_report_partial: false,
    ...changes,
  };
}

export function createTopic(title: string, results: Result[], changes: Partial<Topic> = {}): Topic {
  return {
    topic_id: "sql",
    template_id: title,
    title,
    is_recurring_weakness: false,
    change: null,
    results,
    ...changes,
  };
}

/** Two templates use the same topic id. */
export const PERSONAL_PROGRESS: Topic[] = ["SQL for analysts", "SQL for backend"].map((title) =>
  createTopic(
    title,
    [createResult("first", 1, { level: "junior" }), createResult("second", 3, { verdict: "strong" })],
    { change: "improved" },
  ),
);

export const TEAM_PROGRESS: Topic[] = [createTopic("Incident response", [createResult("team", 2)])];
