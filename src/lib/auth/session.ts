import { decodeAccessToken } from "./jwt";
import { tokenStore } from "./token-store";

/**
 * Longer than the server waits for the Backend. The old refresh token is dead as soon as the Backend has read it, so a
 * page that gives up early loses the new one and the session.
 */
const REFRESH_TIMEOUT_MS = 12_000;

const REFRESH_LOCK = "ait-refresh";
const LATE_LOGOUT_LOCK = "ait-late-logout";

const queues = new Map<string, Promise<unknown>>();

/** Without the locks of the browser at least the requests of one tab take turns. */
function runInQueue<T>(
  name: string,
  operation: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  const queue = queues.get(name) ?? Promise.resolve();
  const cancelled = new Promise<never>((_, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason));
  });
  const result = Promise.race([queue, cancelled]).then(operation);
  queues.set(name, Promise.allSettled([queue, result]));
  return result;
}

/** A page without HTTPS has no locks. A browser that blocks the data of the site has them and refuses every request. */
async function withLock<T>(
  name: string,
  operation: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (typeof navigator === "undefined" || !navigator.locks) {
    return runInQueue(name, operation, signal);
  }
  let isGranted = false;
  try {
    return await navigator.locks.request(name, { signal }, () => {
      isGranted = true;
      return operation();
    });
  } catch (error) {
    const isRefused = error instanceof DOMException && error.name === "SecurityError";
    if (isGranted || !isRefused) throw error;
    return runInQueue(name, operation, signal);
  }
}

/**
 * The browser applies Set-Cookie even when the caller ignores a stale response. So every writer of the refresh cookie
 * takes a turn, in the other tabs too. The signal ends only the wait for the turn.
 */
export function withSessionLock<T>(operation: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  return withLock(REFRESH_LOCK, operation, signal);
}

/** For a log-out that did not get its turn, and for the login that must wait for it. */
export function withLateLogoutLock<T>(operation: () => Promise<T>): Promise<T> {
  return withLock(LATE_LOGOUT_LOCK, operation);
}

async function restore(signal: AbortSignal): Promise<string | null> {
  if (!tokenStore.isCurrent(signal) || !tokenStore.canRestore()) return null;
  const previous = tokenStore.getAccessToken();
  const response = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
    signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
  }).catch(() => null);
  if (!response || !tokenStore.isCurrent(signal)) return null;
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) tokenStore.clear();
    return null;
  }

  const data: unknown = await response.json().catch(() => null);
  if (!tokenStore.isCurrent(signal)) return null;
  const token =
    data && typeof data === "object" && "access_token" in data ? data.access_token : null;
  const before = previous ? decodeAccessToken(previous) : null;
  const after = typeof token === "string" ? decodeAccessToken(token) : null;
  if (typeof token !== "string" || !after) {
    tokenStore.clear();
    return null;
  }
  if (previous && (before?.id !== after.id || before.auth_version !== after.auth_version)) {
    // Another tab has changed the cookie. Nothing of this page belongs to the new session.
    tokenStore.end("other_session");
    return null;
  }
  tokenStore.rotate(token);
  return token;
}

let pending: { signal: AbortSignal; result: Promise<string | null> } | undefined;

export function refreshAccessToken(): Promise<string | null> {
  const signal = tokenStore.sessionSignal();
  if (pending?.signal === signal) return pending.result;
  const result = withSessionLock(() => restore(signal)).finally(() => {
    if (pending?.signal === signal) pending = undefined;
  });
  pending = { signal, result };
  return result;
}
