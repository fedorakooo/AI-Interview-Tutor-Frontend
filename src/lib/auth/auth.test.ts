import { describe, expect, it } from "vitest";
import { isPlatformAdmin } from "./jwt";
import { HOME_PATH, loginPath, safeRedirect } from "./redirect";

describe("safeRedirect", () => {
  it("keeps the path and the query", () => {
    const target = "/interview-report?workspace_id=a&session_id=b";
    expect(safeRedirect(target)).toBe(target);
    expect(new URL(loginPath(target), "http://x").searchParams.get("redirect")).toBe(target);
  });

  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "javascript:alert(1)", "", null])(
    "refuses %s",
    (target) => expect(safeRedirect(target)).toBe(HOME_PATH),
  );
});

describe("isPlatformAdmin", () => {
  it.each(["ADMIN", "PLATFORM_ADMIN"])("accepts %s", (role) => {
    expect(isPlatformAdmin(role)).toBe(true);
  });

  it.each(["MODERATOR", "USER", undefined])("refuses %s", (role) => {
    expect(isPlatformAdmin(role)).toBe(false);
  });
});
