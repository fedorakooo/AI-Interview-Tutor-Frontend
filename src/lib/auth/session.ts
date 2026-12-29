import { decodeAccessToken } from "./jwt";
import { tokenStore } from "./token-store";

let queue = Promise.resolve();

// The browser applies Set-Cookie even when the caller ignores a stale response.
// Serialize every writer of the refresh cookie, including login and logout.
export function withSessionLock<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("ait-refresh", operation);
  }
  const next = queue.then(operation);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function restore(signal: AbortSignal): Promise<string | null> {
  if (!tokenStore.isCurrent(signal) || !tokenStore.canRestore()) return null;
  const previous = tokenStore.getAccessToken();
  const response = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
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
  if (
    typeof token !== "string" ||
    !after?.id ||
    (previous && (before?.id !== after.id || before.auth_version !== after.auth_version))
  ) {
    tokenStore.clear();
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
