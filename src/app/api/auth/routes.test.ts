// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as login } from "./login/route";
import { POST as logout } from "./logout/route";
import { POST as refresh } from "./refresh/route";

const fetchMock = vi.fn<typeof fetch>();
const TOKENS = { access_token: "access", refresh_token: "secret-refresh", auth_type: "Bearer" };

function request(path: string, { body, cookie }: { body?: unknown; cookie?: string } = {}) {
  return new NextRequest(`http://localhost:3000/api/auth/${path}`, {
    method: "POST",
    headers: cookie ? { cookie: `ait_refresh=${cookie}` } : {},
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** What the Backend got with the given call. */
function sent(call = 0) {
  const [url, init] = fetchMock.mock.calls[call] ?? [];
  return {
    url: String(url),
    method: init?.method,
    type: new Headers(init?.headers).get("Content-Type"),
    form: Object.fromEntries(new URLSearchParams(String(init?.body))),
  };
}

function backendAnswers(...statuses: number[]): void {
  for (const status of statuses) {
    fetchMock.mockResolvedValueOnce(Response.json({ detail: "Refused" }, { status }));
  }
}

const cookieOf = (response: Response) => response.headers.get("Set-Cookie");

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("login", () => {
  it("sends a form and keeps the refresh token in a cookie that scripts cannot read", async () => {
    fetchMock.mockResolvedValueOnce(Response.json(TOKENS));
    const response = await login(
      request("login", { body: { username: "robin", password: "a&b=c" } }),
    );

    expect(sent()).toEqual({
      url: "http://localhost/api/v1/auth/token",
      method: "POST",
      type: "application/x-www-form-urlencoded",
      form: { username: "robin", password: "a&b=c" },
    });
    expect(await response.json()).toEqual({ access_token: "access", auth_type: "Bearer" });
    expect(cookieOf(response)).toMatch(/^ait_refresh=secret-refresh;/);
    expect(cookieOf(response)).toMatch(/; HttpOnly/i);
    expect(cookieOf(response)).toMatch(/; SameSite=lax/i);
  });

  it("passes a refusal on without a cookie", async () => {
    backendAnswers(401);
    const response = await login(request("login", { body: { username: "a", password: "b" } }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ detail: "Refused" });
    expect(cookieOf(response)).toBeNull();
  });

  it("does not ask the Backend without a password", async () => {
    const response = await login(request("login", { body: { username: "a" } }));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("refresh", () => {
  it("exchanges the cookie for a new one", async () => {
    fetchMock.mockResolvedValueOnce(Response.json(TOKENS));
    const response = await refresh(request("refresh", { cookie: "old" }));

    expect(sent()).toMatchObject({
      url: "http://localhost/api/v1/auth/refresh",
      type: "application/x-www-form-urlencoded",
      form: { refresh_token: "old" },
    });
    expect(await response.json()).toEqual({ access_token: "access", auth_type: "Bearer" });
    expect(cookieOf(response)).toMatch(/^ait_refresh=secret-refresh;.*HttpOnly/i);
  });

  it("answers 401 without a cookie and does not ask the Backend", async () => {
    expect((await refresh(request("refresh"))).status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([401, 403])("forgets the cookie after %i", async (status) => {
    backendAnswers(status);
    const response = await refresh(request("refresh", { cookie: "old" }));
    expect(response.status).toBe(status);
    expect(cookieOf(response)).toMatch(/^ait_refresh=;.*Max-Age=0/i);
  });

  it.each([429, 500, 503])("keeps the cookie after %i", async (status) => {
    backendAnswers(status);
    const response = await refresh(request("refresh", { cookie: "old" }));
    expect(response.status).toBe(status);
    expect(cookieOf(response)).toBeNull();
  });
});

describe("refresh with a slow Backend", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      const controller = new AbortController();
      setTimeout(() => controller.abort(), ms);
      return controller.signal;
    });
  });

  const answerAfter = (delay: number) =>
    fetchMock.mockImplementationOnce(
      (_url, init) =>
        new Promise((resolve, reject) => {
          setTimeout(() => resolve(Response.json(TOKENS)), delay);
          init?.signal?.addEventListener("abort", () => reject(new Error("Too late")));
        }),
    );

  // The Backend takes a refresh token once, so a lost answer would sign the person out.
  it("waits 5 seconds for the new cookie", async () => {
    answerAfter(5_000);
    const answer = refresh(request("refresh", { cookie: "old" }));
    await vi.advanceTimersByTimeAsync(5_000);
    const response = await answer;
    expect(response.status).toBe(200);
    expect(cookieOf(response)).toMatch(/^ait_refresh=secret-refresh;/);
  });

  it("gives up before the page does and keeps the cookie", async () => {
    answerAfter(60_000);
    const answer = refresh(request("refresh", { cookie: "old" }));
    const inTime = Promise.race([
      answer,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 11_900)),
    ]);
    await vi.advanceTimersByTimeAsync(11_900);
    const response = await inTime;
    expect(response?.status).toBe(504);
    expect(cookieOf(response!)).toBeNull();
  });
});

describe("logout", () => {
  const leave = async () => {
    vi.useFakeTimers();
    const answer = logout(request("logout", { cookie: "old" }));
    await vi.runAllTimersAsync();
    const response = await answer;
    expect(response.status).toBe(200);
    expect(cookieOf(response)).toMatch(/^ait_refresh=;.*Max-Age=0/i);
    return response.json();
  };

  it("revokes the token and deletes the cookie", async () => {
    backendAnswers(200);
    expect(await leave()).toEqual({ revoked: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sent()).toMatchObject({
      url: "http://localhost/api/v1/auth/logout",
      type: "application/x-www-form-urlencoded",
      form: { refresh_token: "old" },
    });
  });

  it.each([429, 503])("tries once more after %i", async (status) => {
    backendAnswers(status, 200);
    expect(await leave()).toEqual({ revoked: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sent(1).form).toEqual({ refresh_token: "old" });
  });

  it.each([429, 500])("says that the token still works after %i twice", async (status) => {
    backendAnswers(status, status);
    expect(await leave()).toEqual({ revoked: false });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("deletes the cookie without the Backend", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    expect(await leave()).toEqual({ revoked: false });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("takes a token that does not work any more for a revoked one", async () => {
    backendAnswers(401);
    expect(await leave()).toEqual({ revoked: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
