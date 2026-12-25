import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    tokenStore.setAccessToken("old");
    fetchMock.mockImplementation(async (input, init) => {
      if (String(input) === "/api/auth/refresh") return answer(200, { access_token: "new" });
      const isNew = new Headers(init?.headers).get("Authorization") === "Bearer new";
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
