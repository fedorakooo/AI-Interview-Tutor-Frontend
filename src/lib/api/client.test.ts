import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { refreshAccessToken } from "@/lib/auth/session";
import { authApi } from "./auth";
import { tokenStore } from "@/lib/auth/token-store";
import { apiRequest, AppError, NETWORK_ERROR, parseError } from "./client";
import { core } from "./core";

const fetchMock = vi.fn<typeof fetch>();

function answer(status: number, body: unknown = {}): Response {
  return new Response(JSON.stringify(body), { status });
}

function headersOf(call: number): Headers {
  return new Headers(fetchMock.mock.calls[call]?.[1]?.headers);
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  tokenStore.clear();
});
afterEach(() => vi.unstubAllGlobals());

describe("parseError", () => {
  it("keeps the code and the other fields of the body", () => {
    const error = parseError(409, {
      code: "INTERVIEW_SESSION_ACTIVE",
      detail: "Active",
      active_session_id: "session",
    });
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ status: 409, errorCode: "INTERVIEW_SESSION_ACTIVE" });
    expect(error.details.active_session_id).toBe("session");
  });

  it("does not read the old name of the code", () => {
    expect(parseError(409, { error_code: "OLD", detail: "Old" }).errorCode).toBeUndefined();
  });

  it("returns a general message for an unknown body", () => {
    expect(parseError(500, null).message).toBe("Request failed");
  });
});

describe("apiRequest", () => {
  it("refreshes the token once for parallel requests", async () => {
    tokenStore.setAccessToken(access("first") + "-old");
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/auth/refresh")
        return answer(200, { access_token: access("first") });
      const isNew = new Headers(init?.headers).get("Authorization") === "Bearer " + access("first");
      return isNew ? answer(200, { ok: true }) : answer(401, { detail: "Expired" });
    });

    await expect(Promise.all([apiRequest("/a"), apiRequest("/b")])).resolves.toHaveLength(2);
    const refreshes = fetchMock.mock.calls.filter(([url]) => String(url) === "/api/auth/refresh");
    expect(refreshes).toHaveLength(1);
  });

  it("forgets the token when the session is over", async () => {
    tokenStore.setAccessToken("old");
    fetchMock.mockImplementation(async () => answer(401, { detail: "Expired" }));
    await expect(apiRequest("/a")).rejects.toMatchObject({ status: 401 });
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it("tells a lost network from an answer of the server", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(apiRequest("/a")).rejects.toMatchObject({ errorCode: NETWORK_ERROR });
  });
});

describe("core", () => {
  it("builds the address and sends the idempotency key", async () => {
    fetchMock.mockImplementation(async () => answer(201, { id: "session" }));
    await core.post("/api/v1/workspaces/{workspace_id}/interview-sessions", {
      path: { workspace_id: "a/b" },
      idempotencyKey: "key",
      body: { template_version_id: "version" },
    });
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      "http://localhost/api/v1/workspaces/a%2Fb/interview-sessions",
    );
    expect(headersOf(0).get("Idempotency-Key")).toBe("key");
  });
});

function access(id: string, version = 1): string {
  return `e30.${btoa(JSON.stringify({ id, username: id, role: "USER", is_blocked: false, auth_version: version })).replace(/=+$/, "")}.signature`;
}

describe("account boundaries", () => {
  it("never repeats a profile change with another account's refresh cookie", async () => {
    tokenStore.setAccessToken(access("first"));
    fetchMock
      .mockResolvedValueOnce(answer(401))
      .mockResolvedValueOnce(answer(200, { access_token: access("second") }))
      .mockResolvedValueOnce(answer(200));
    await expect(
      apiRequest("/api/v1/user/me/", { method: "PATCH", body: {} }),
    ).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(tokenStore.hasTokens()).toBe(false);
  });
});

it.each(["login", "logout"])("ignores an old refresh after %s", async (action) => {
  tokenStore.setAccessToken(access("first"));
  const next = action === "login" ? access("second") : null;
  fetchMock
    .mockResolvedValueOnce(answer(401))
    .mockImplementationOnce(async () => {
      if (next) tokenStore.setAccessToken(next);
      else tokenStore.clear();
      return answer(200, { access_token: access("first") });
    })
    .mockResolvedValueOnce(answer(200));
  await expect(apiRequest("/private")).rejects.toMatchObject({ status: 401 });
  expect(tokenStore.getAccessToken()).toBe(next);
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("discards a delayed response after the account changes", async () => {
  tokenStore.setAccessToken(access("first"));
  fetchMock.mockImplementationOnce(async () => {
    tokenStore.setAccessToken(access("second"));
    return answer(200, { name: "private" });
  });
  await expect(apiRequest("/private")).rejects.toMatchObject({ errorCode: "SESSION_CHANGED" });
});

it.each([
  "/api/v1/auth/mfa/verify",
  "/api/v1/auth/mfa/replacement/verify",
  "/api/v1/auth/mfa/recovery-codes",
] as const)("does not rotate tokens or repeat a rejected MFA code at %s", async (path) => {
  tokenStore.setAccessToken(access("first"));
  fetchMock.mockResolvedValue(answer(401));
  await expect(core.post(path, { body: { code: "000000" } })).rejects.toMatchObject({
    status: 401,
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(tokenStore.hasTokens()).toBe(true);
});

it("renews a dead token before the first check of an authenticator code", async () => {
  tokenStore.setAccessToken(access("first"));
  fetchMock
    .mockResolvedValueOnce(answer(401, { detail: "Expired", code: "TOKEN_EXPIRED" }))
    .mockResolvedValueOnce(answer(200, { access_token: access("first") }))
    .mockResolvedValueOnce(answer(401, { detail: "Invalid MFA code", code: "INVALID_MFA_CODE" }));
  await expect(
    core.post("/api/v1/auth/mfa/verify", { body: { code: "000000" } }),
  ).rejects.toMatchObject({ errorCode: "INVALID_MFA_CODE" });
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it.each([504, 429, null])("a failed refresh (%s) is no reason to sign out", async (status) => {
  tokenStore.setAccessToken(access("first"));
  fetchMock.mockResolvedValueOnce(answer(401));
  if (status) fetchMock.mockResolvedValueOnce(answer(status));
  else fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  await expect(apiRequest("/private")).rejects.toMatchObject({ status: 503 });
  expect(tokenStore.hasTokens()).toBe(true);
});

it("rejects a stale session version even for the same account", async () => {
  tokenStore.setAccessToken(access("first", 1));
  fetchMock
    .mockResolvedValueOnce(answer(401))
    .mockResolvedValueOnce(answer(200, { access_token: access("first", 2) }));
  await expect(apiRequest("/private")).rejects.toMatchObject({ errorCode: "SESSION_CHANGED" });
  expect(fetchMock).toHaveBeenCalledTimes(2);
  expect(tokenStore.hasTokens()).toBe(false);
});

it("finishes an outstanding refresh before clearing the cookie and never restores it after logout", async () => {
  tokenStore.setAccessToken(access("first"));
  let finish!: (response: Response) => void;
  const delayed = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  fetchMock.mockReturnValueOnce(delayed).mockResolvedValueOnce(answer(200));
  const refresh = refreshAccessToken();
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  const logout = authApi.logout();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  finish(answer(200, { access_token: access("first") }));
  await expect(refresh).resolves.toBeNull();
  await logout;
  expect(tokenStore.hasTokens()).toBe(false);
  await expect(refreshAccessToken()).resolves.toBeNull();
  expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
    "/api/auth/refresh",
    "/api/auth/logout",
  ]);
});

it("does not restore a cookie after an offline logout, but allows an explicit login", async () => {
  tokenStore.setAccessToken(access("first"));
  fetchMock
    .mockRejectedValueOnce(new TypeError("Offline"))
    .mockResolvedValueOnce(answer(200, { access_token: access("second"), auth_type: "BEARER" }));
  await authApi.logout();
  await expect(refreshAccessToken()).resolves.toBeNull();
  await authApi.login({ username: "second", password: "example" });
  expect(tokenStore.getAccessToken()).toBe(access("second"));
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it("rejects malformed login responses without opening a session", async () => {
  fetchMock.mockResolvedValueOnce(answer(200, { access_token: "invalid", auth_type: "BEARER" }));
  await expect(authApi.login({ username: "test", password: "example" })).rejects.toMatchObject({
    status: 502,
  });
  expect(tokenStore.hasTokens()).toBe(false);
});

it("does not turn a request without a session into an authenticated mutation", async () => {
  fetchMock
    .mockResolvedValueOnce(answer(401))
    .mockResolvedValueOnce(answer(200, { access_token: access("second") }))
    .mockResolvedValueOnce(answer(200));
  await expect(apiRequest("/private", { method: "PATCH", body: {} })).rejects.toMatchObject({
    status: 401,
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
