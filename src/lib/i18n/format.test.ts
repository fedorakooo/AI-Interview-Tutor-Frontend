import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime } from "./format";

const NOON = "2026-12-01T12:00:00Z";

describe("dates", () => {
  it("keeps the year of a Russian date in one piece", () => {
    expect(formatDate(NOON, "ru")).toBe("1 дек. 2026\u00a0г.");
    expect(formatDateTime(NOON, "ru")).toMatch(/^1 дек\. 2026\u00a0г\., /);
  });

  it("leaves English dates alone", () => {
    expect(formatDate(NOON, "en")).toBe("Dec 1, 2026");
  });
});
