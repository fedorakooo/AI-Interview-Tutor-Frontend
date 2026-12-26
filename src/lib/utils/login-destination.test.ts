import { describe, expect, it } from "vitest";
import { loginDestination } from "./login-destination";

describe("loginDestination", () => {
  it.each([null, "", "https://example.org", "//example.org", "/\\example.org", "/\t/example.org", "javascript:void(0)"])(
    "falls back to the dashboard for %j",
    (value) => expect(loginDestination(value)).toBe("/dashboard"),
  );

  it.each(["/pricing", "/onboarding", "/sessions?page=2#latest"])(
    "keeps local destination %s",
    (value) => expect(loginDestination(value)).toBe(value),
  );
});
