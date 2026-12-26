import { afterEach, describe, expect, it, vi } from "vitest";
import { apiRequest, AppError, parseError } from "@/lib/api/client";
import { tokenStore } from "@/lib/auth/token-store";

describe("parseError", () => {
  it("parses practice nested detail shape", () => {
    const error = parseError(400, {
      detail: { error_code: "PLAN_NOT_READY", message: "Plan is still generating" },
    });

    expect(error).toBeInstanceOf(AppError);
    expect(error.message).toBe("Plan is still generating");
    expect(error.status).toBe(400);
    expect(error.errorCode).toBe("PLAN_NOT_READY");
  });

  it("parses user-management string detail shape", () => {
    const error = parseError(403, {
      detail: "User is blocked",
      error_code: "BLOCKED",
    });

    expect(error.message).toBe("User is blocked");
    expect(error.status).toBe(403);
    expect(error.errorCode).toBe("BLOCKED");
  });

  it("returns generic message for unknown body", () => {
    const error = parseError(500, null);
    expect(error.message).toBe("Request failed");
    expect(error.status).toBe(500);
  });
});

describe("session refresh", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    tokenStore.clear();
  });

  it("does not restore a signed-out session or retry its request", async () => {
    tokenStore.setAccessToken("first");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockImplementationOnce(async () => {
        tokenStore.clear();
        return Response.json({ access_token: "expired-session" });
      });
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiRequest("/me")).rejects.toMatchObject({ name: "AbortError" });
    expect(tokenStore.getAccessToken()).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("does not refresh an old request after another account logs in", async () => {
    tokenStore.setAccessToken("first");
    const fetchMock = vi.fn().mockImplementationOnce(async () => {
      tokenStore.setAccessToken("second");
      return new Response(null, { status: 401 });
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiRequest("/me")).rejects.toMatchObject({ name: "AbortError" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(tokenStore.getAccessToken()).toBe("second");
  });

  it("shares a refresh across concurrent requests and retries both", async () => {
    tokenStore.setAccessToken("first");
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(new Response(null, { status: 401 }))
      .mockResolvedValueOnce(Response.json({ access_token: "updated" }))
      .mockResolvedValueOnce(Response.json(1))
      .mockResolvedValueOnce(Response.json(2));
    vi.stubGlobal("fetch", fetchMock);
    expect(await Promise.all([apiRequest("/a"), apiRequest("/b")])).toEqual([1, 2]);
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(tokenStore.getAccessToken()).toBe("updated");
  });
});
