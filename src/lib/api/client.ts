import { env } from "@/lib/env";
import { decodeAccessToken } from "@/lib/auth/jwt";
import { tokenStore } from "@/lib/auth/token-store";

export const NETWORK_ERROR = "NETWORK_ERROR";

export class AppError extends Error {
  constructor(
    message: string,
    public status: number,
    public errorCode?: string,
    /** The whole body, because some codes come with a field such as `active_session_id`. */
    public details: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Longer than the server waits for the Backend. The old refresh token is dead as soon as the Backend has read it, so a
 * page that gives up early loses the new one and the session.
 */
const REFRESH_TIMEOUT_MS = 12_000;

let refreshPromise: Promise<string | null> | null = null;

function isSamePerson(token: string, other: string): boolean {
  return decodeAccessToken(token)?.id === decodeAccessToken(other)?.id;
}

async function requestAccessToken(): Promise<string | null> {
  if (!tokenStore.canRestore()) {
    tokenStore.clear();
    return null;
  }
  const previous = tokenStore.getAccessToken();
  const generation = tokenStore.getGeneration();
  const answer = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
    signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
  })
    .then(async (response) => ({
      status: response.status,
      token: response.ok ? ((await response.json()) as { access_token: string }).access_token : null,
    }))
    .catch(() => null);

  // A login or a log-out can happen while this request runs. Its result must stay.
  const current = tokenStore.getAccessToken();
  if (current !== previous) return current;
  if (generation !== tokenStore.getGeneration() || !tokenStore.canRestore()) return null;

  if (!answer?.token) {
    if (answer?.status === 401) tokenStore.clear();
    return null;
  }
  if (previous && !isSamePerson(previous, answer.token)) {
    // Another tab has changed the cookie. Nothing of this page belongs to the new person.
    tokenStore.end("other_person");
    return null;
  }
  tokenStore.setAccessToken(answer.token);
  return answer.token;
}

let queue: Promise<unknown> = Promise.resolve();

/** A page without HTTPS has no locks. Then at least the requests of one tab take turns. */
function runInQueue<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  const cancelled = new Promise<never>((_, reject) => {
    signal?.addEventListener("abort", () => reject(signal.reason));
  });
  const result = Promise.race([queue, cancelled]).then(task);
  queue = Promise.allSettled([queue, result]);
  return result;
}

/**
 * The requests that read or write the refresh cookie take turns, in the other tabs too. The signal ends only the wait
 * for the turn.
 */
export async function withRefreshLock<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  return typeof navigator !== "undefined" && navigator.locks
    ? await navigator.locks.request("ait-refresh", { signal }, task)
    : await runInQueue(task, signal);
}

/**
 * Exchange the refresh cookie for a new access token. The cookie works once, so parallel callers share one request and
 * parallel tabs take turns.
 */
export async function refreshAccessToken(): Promise<string | null> {
  refreshPromise ??= withRefreshLock(requestAccessToken).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

export function parseError(status: number, body: unknown): AppError {
  if (body && typeof body === "object") {
    const details = body as Record<string, unknown>;
    if (typeof details.detail === "string") {
      const code = typeof details.code === "string" ? details.code : undefined;
      return new AppError(details.detail, status, code, details);
    }
  }
  return new AppError("Request failed", status);
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  form?: Record<string, string>;
}

async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new AppError("The server is not reachable", 0, NETWORK_ERROR);
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, body, form, headers, ...init } = options;

  const reqHeaders = new Headers(headers);

  if (form) {
    reqHeaders.set("Content-Type", "application/x-www-form-urlencoded");
  } else if (body !== undefined && !(body instanceof FormData)) {
    reqHeaders.set("Content-Type", "application/json");
  }

  const token = auth ? tokenStore.getAccessToken() : null;
  if (token) {
    reqHeaders.set("Authorization", `Bearer ${token}`);
  }

  let reqBody: BodyInit | undefined;
  if (form) {
    reqBody = new URLSearchParams(form);
  } else if (body instanceof FormData) {
    reqBody = body;
  } else if (body !== undefined) {
    reqBody = JSON.stringify(body);
  }

  const url = `${env.NEXT_PUBLIC_API_BASE_URL}${path}`;
  let response = await send(url, { ...init, headers: reqHeaders, body: reqBody });

  if (response.status === 401 && auth) {
    const newToken = await refreshAccessToken();
    // Another person can be signed in by now, and must not send what the previous one wrote.
    if (newToken && (!token || isSamePerson(token, newToken))) {
      reqHeaders.set("Authorization", `Bearer ${newToken}`);
      response = await send(url, { ...init, headers: reqHeaders, body: reqBody });
    }
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    throw parseError(response.status, errBody);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
