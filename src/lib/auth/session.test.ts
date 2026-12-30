import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** One browser with a cookie, several tabs with modules of their own, and a server that can be slow. */
let cookie: string | null;
let refreshDelay: number;
let logoutDelay: number;
let sent: { url: string; authorization: string | null }[];

const encode = (value: object) =>
  btoa(JSON.stringify(value)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const claimsOf = (person: string, version: number) =>
  encode({ id: person, version, username: person, role: "USER", is_blocked: false });
const tokenOf = (person: string, version = 1) =>
  `${encode({ alg: "none" })}.${claimsOf(person, version)}.signature`;

/** The answer comes after the delay, unless the page gives up. Then its cookie is lost as well. */
async function delayed(ms: number, signal?: AbortSignal | null): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

const server: typeof fetch = async (input, init) => {
  const url = String(input);
  const authorization = new Headers(init?.headers).get("Authorization");
  sent.push({ url, authorization });
  if (url === "/api/auth/refresh") {
    const person = cookie;
    if (!person) return Response.json({}, { status: 401 });
    await delayed(refreshDelay, init?.signal);
    cookie = person;
    return Response.json({ access_token: tokenOf(person, 2) });
  }
  if (url === "/api/auth/logout") {
    if (logoutDelay) await delayed(logoutDelay, init?.signal);
    cookie = null;
    return Response.json({ revoked: true });
  }
  if (url === "/api/auth/login") {
    cookie = JSON.parse(String(init?.body)).username;
    return Response.json({ access_token: tokenOf(cookie!), auth_type: "BEARER" });
  }
  return authorization?.includes(encode({ alg: "none" })) && !authorization.includes(EXPIRED)
    ? Response.json({ ok: true })
    : Response.json({ detail: "Expired" }, { status: 401 });
};
const EXPIRED = claimsOf("alice", 0);

function createLocks() {
  const tails = new Map<string, Promise<unknown>>();
  return {
    request(name: string, { signal }: { signal?: AbortSignal }, task: () => Promise<unknown>) {
      return new Promise((resolve, reject) => {
        let isGranted = false;
        signal?.addEventListener("abort", () => !isGranted && reject(signal.reason));
        const turn = (tails.get(name) ?? Promise.resolve()).then(async () => {
          if (signal?.aborted) return;
          isGranted = true;
          await task().then(resolve, reject);
        });
        tails.set(name, turn);
      });
    },
  };
}

async function openTab() {
  vi.resetModules();
  const { apiRequest } = await import("@/lib/api/client");
  const { refreshAccessToken } = await import("./session");
  const { authApi } = await import("@/lib/api/auth");
  const { tokenStore } = await import("./token-store");
  return {
    apiRequest,
    refreshAccessToken,
    tokenStore,
    logOut: () => authApi.logout(),
    logIn: (person: string) => authApi.login({ username: person, password: "password" }),
  };
}

async function refreshNow(tab: Awaited<ReturnType<typeof openTab>>) {
  const answer = tab.refreshAccessToken();
  await vi.advanceTimersByTimeAsync(10);
  return answer;
}

const sentTo = (url: string) => sent.filter((request) => request.url === url);

/** The browser tells the other tabs about a change of the storage. */
function announce(key: string): void {
  window.dispatchEvent(new StorageEvent("storage", { key, newValue: localStorage.getItem(key) }));
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new DOMException("Too late", "TimeoutError")), ms);
    return controller.signal;
  });
  cookie = "alice";
  refreshDelay = 0;
  logoutDelay = 0;
  sent = [];
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal("fetch", server);
  Object.defineProperty(navigator, "locks", {
    value: createLocks(),
    configurable: true,
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, "locks");
});

describe.each(["with", "without"])("a login %s the locks of the browser", (kind) => {
  beforeEach(() => {
    if (kind === "without") Reflect.deleteProperty(navigator, "locks");
  });

  it("wins over a refresh that started before it", async () => {
    const tab = await openTab();
    refreshDelay = 800;
    const refresh = tab.refreshAccessToken();
    await vi.advanceTimersByTimeAsync(100);
    const login = tab.logIn("bob");
    await vi.advanceTimersByTimeAsync(5_000);
    await login;
    // The page behind the form must not open as Alice in the meantime.
    expect(await refresh).toBeNull();
    expect(tab.tokenStore.getAccessToken()).toBe(tokenOf("bob"));
    expect(cookie).toBe("bob");
  });

  it("wins after a log-out that met a hanging refresh", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(tokenOf("alice"));
    refreshDelay = 60_000;
    const refresh = tab.refreshAccessToken();
    await vi.advanceTimersByTimeAsync(50);
    const logout = tab.logOut();
    await vi.advanceTimersByTimeAsync(12_000);
    await logout;
    expect(sentTo("/api/auth/logout")).toHaveLength(1);
    expect(cookie).toBeNull();

    // The refresh has given up its turn, so the login does not wait for it.
    let isSignedIn = false;
    void tab.logIn("bob").then(() => (isSignedIn = true));
    await vi.advanceTimersByTimeAsync(1_000);
    expect(isSignedIn).toBe(true);
    await refresh;
    expect(tab.tokenStore.getAccessToken()).toBe(tokenOf("bob"));
    expect(cookie).toBe("bob");
  });
});

it("the late answer to a log-out does not delete the cookie of the next login", async () => {
  const first = await openTab();
  first.tokenStore.setAccessToken(tokenOf("alice"));
  const second = await openTab();
  refreshDelay = 8_000;
  logoutDelay = 4_500;
  void first.refreshAccessToken();
  await vi.advanceTimersByTimeAsync(50);
  const logOut = first.logOut();
  announce("ait_session");
  await vi.advanceTimersByTimeAsync(1_000);
  const logIn = second.logIn("bob");
  await vi.advanceTimersByTimeAsync(20_000);
  await Promise.all([logOut, logIn]);
  expect(sentTo("/api/auth/logout")).toHaveLength(1);
  expect(cookie).toBe("bob");
  expect(second.tokenStore.getAccessToken()).toBe(tokenOf("bob"));
});

it("a tab leaves its session when the storage of the browser is cleared", async () => {
  const tab = await openTab();
  tab.tokenStore.setAccessToken(tokenOf("alice"));
  localStorage.clear();
  window.dispatchEvent(new StorageEvent("storage", { key: null }));
  expect(tab.tokenStore.hasTokens()).toBe(false);
  expect(await refreshNow(tab)).toBe(tokenOf("alice", 2));
});

it("a slow refresh keeps the person signed in", async () => {
  const tab = await openTab();
  tab.tokenStore.setAccessToken(tokenOf("alice"));
  refreshDelay = 5_000;
  const refresh = tab.refreshAccessToken();
  await vi.advanceTimersByTimeAsync(5_000);
  expect(await refresh).toBe(tokenOf("alice", 2));
  expect(tab.tokenStore.getAccessToken()).toBe(tokenOf("alice", 2));
});

it("the late cookie of a refresh opens nothing after a log-out", async () => {
  const tab = await openTab();
  tab.tokenStore.setAccessToken(tokenOf("alice"));
  refreshDelay = 8_000;
  const refresh = tab.refreshAccessToken();
  await vi.advanceTimersByTimeAsync(50);
  const logout = tab.logOut();
  await vi.advanceTimersByTimeAsync(6_000);
  await logout;
  expect(cookie).toBeNull();
  await vi.advanceTimersByTimeAsync(6_000);
  expect(cookie).toBe("alice");
  expect(await refresh).toBeNull();
  expect(await refreshNow(tab)).toBeNull();
  expect(sentTo("/api/auth/refresh")).toHaveLength(1);
});

it("a log-out closes the session even when another tab keeps the lock", async () => {
  const tab = await openTab();
  tab.tokenStore.setAccessToken(tokenOf("alice"));
  void navigator.locks.request("ait-refresh", {}, () => new Promise(() => {}));
  const logout = tab.logOut();
  await vi.advanceTimersByTimeAsync(12_000);
  await logout;
  expect(sentTo("/api/auth/logout")).toHaveLength(1);
});

describe("a tab of a person who is not signed in any more", () => {
  const OLD = `${encode({ alg: "none" })}.${EXPIRED}.signature`;

  it("does not repeat a request as another person", async () => {
    const tab = await openTab();
    const ends: string[] = [];
    tab.tokenStore.setAccessToken(OLD);
    tab.tokenStore.subscribeToEnd((reason) => ends.push(reason));
    cookie = "bob";
    const request = tab.apiRequest("/write", {
      method: "POST",
      body: { text: "by Alice" },
    });
    const result = expect(request).rejects.toMatchObject({ status: 401 });
    await vi.advanceTimersByTimeAsync(100);
    await result;
    expect(sentTo("http://localhost/write")).toHaveLength(1);
    expect(ends).toEqual(["other_session"]);
    expect(tab.tokenStore.getAccessToken()).toBeNull();
  });

  it("does not repeat a request of the previous person after a login in the same tab", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(OLD);
    const request = tab.apiRequest("/write", { method: "POST" });
    const result = expect(request).rejects.toMatchObject({ status: 401 });
    cookie = "bob";
    tab.tokenStore.setAccessToken(tokenOf("bob"));
    await vi.advanceTimersByTimeAsync(100);
    await result;
    expect(sentTo("http://localhost/write")).toHaveLength(1);
  });

  it("repeats the request of the same person", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(OLD);
    const request = tab.apiRequest("/write", { method: "POST" });
    await vi.advanceTimersByTimeAsync(100);
    await expect(request).resolves.toEqual({ ok: true });
  });

  it("hears about a log-out and about a login in another tab", async () => {
    const first = await openTab();
    first.tokenStore.setAccessToken(tokenOf("alice"));
    const second = await openTab();
    const third = await openTab();
    const ends: string[] = [];
    for (const tab of [second, third]) {
      expect(tab.tokenStore.getAccessToken()).toBe(tokenOf("alice"));
      tab.tokenStore.subscribeToEnd((reason) => ends.push(reason));
    }
    await first.logOut();
    announce("ait_session");
    expect(ends).toEqual(["signed_out", "signed_out"]);
    expect(second.tokenStore.getAccessToken()).toBeNull();

    await second.logIn("alice");
    announce("ait_session");
    expect(ends).toHaveLength(2);
    await first.logIn("bob");
    announce("ait_session");
    expect(ends).toEqual(["signed_out", "signed_out", "other_session"]);
    expect(first.tokenStore.getAccessToken()).toBe(tokenOf("bob"));
  });
});

describe("a tab that the browser opens again with its old storage", () => {
  const KEY = "ait_access_token";

  it("keeps the session of the same person", async () => {
    (await openTab()).tokenStore.setAccessToken(tokenOf("alice"));
    expect((await openTab()).tokenStore.getAccessToken()).toBe(tokenOf("alice"));
  });

  it("does not open the session after a log-out or for another person", async () => {
    const first = await openTab();
    first.tokenStore.setAccessToken(tokenOf("alice"));
    const old = { ...sessionStorage };
    await first.logOut();
    Object.assign(sessionStorage, old);
    expect((await openTab()).tokenStore.hasTokens()).toBe(false);

    await first.logIn("bob");
    Object.assign(sessionStorage, old);
    const second = await openTab();
    expect(second.tokenStore.hasTokens()).toBe(false);
    expect(await refreshNow(second)).toBe(tokenOf("bob", 2));
  });

  it("does not sign the person in again after a reload during a slow log-out", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(tokenOf("alice"));
    const logOut = tab.logOut();
    expect(sessionStorage.getItem(KEY)).toBe(tokenOf("alice"));
    expect((await openTab()).tokenStore.hasTokens()).toBe(false);
    await vi.advanceTimersByTimeAsync(10);
    await logOut;
  });

  it("notices a log-out that happened while the page was asleep", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(tokenOf("alice"));
    const ends: string[] = [];
    tab.tokenStore.subscribeToEnd((reason) => ends.push(reason));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    expect(ends).toEqual([]);
    localStorage.setItem("ait_session", "signed-out");
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    expect(ends).toEqual(["signed_out"]);
  });
});

describe("a browser that refuses the storage", () => {
  it("still logs out when nothing can be written", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(tokenOf("alice"));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    await tab.logOut();
    expect(sentTo("/api/auth/logout")).toHaveLength(1);
    // The mark stays in memory, so a left cookie opens nothing in this tab.
    cookie = "alice";
    expect(await refreshNow(tab)).toBeNull();
    await tab.logIn("bob");
    expect(await refreshNow(tab)).toBe(tokenOf("bob", 2));
  });

  it("keeps a login after a reload when an old log-out has left its mark in a full storage", async () => {
    const tab = await openTab();
    tab.tokenStore.setAccessToken(tokenOf("alice"));
    await tab.logOut();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    await tab.logIn("bob");
    expect(await refreshNow(await openTab())).toBe(tokenOf("bob", 2));
  });

  it("signs in when the browser has locks and refuses them", async () => {
    vi.spyOn(navigator.locks, "request").mockRejectedValue(
      new DOMException("The request was denied.", "SecurityError"),
    );
    const tab = await openTab();
    await tab.logIn("bob");
    expect(tab.tokenStore.getAccessToken()).toBe(tokenOf("bob"));
  });

  it("opens and signs in when the storage is blocked", async () => {
    for (const name of ["localStorage", "sessionStorage"] as const) {
      vi.spyOn(window, name, "get").mockImplementation(() => {
        throw new DOMException("Blocked", "SecurityError");
      });
    }
    const tab = await openTab();
    await tab.logIn("bob");
    expect(tab.tokenStore.getAccessToken()).toBe(tokenOf("bob"));
    await tab.logOut();
    cookie = "bob";
    expect(await refreshNow(tab)).toBeNull();
  });
});
