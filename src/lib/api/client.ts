import { env } from "@/lib/env";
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

let refreshPromise: Promise<string | null> | null = null;

async function requestAccessToken(): Promise<string | null> {
  if (!tokenStore.canRestore()) {
    tokenStore.clear();
    return null;
  }
  const previous = tokenStore.getAccessToken();
  const res = await fetch("/api/auth/refresh", {
    method: "POST",
    credentials: "same-origin",
  }).catch(() => null);

  if (!res) return null;
  if (!res.ok) {
    // A login can finish while this request runs. Its token must stay.
    if (res.status === 401 && tokenStore.getAccessToken() === previous) tokenStore.clear();
    return null;
  }

  const data = (await res.json()) as { access_token: string };
  if (!tokenStore.canRestore()) return null;
  tokenStore.setAccessToken(data.access_token);
  return data.access_token;
}

/** The refresh cookie changes with every use, so the requests that read it take turns, in the other tabs too. */
export async function withRefreshLock<T>(task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  return typeof navigator !== "undefined" && navigator.locks
    ? await navigator.locks.request("ait-refresh", { signal }, task)
    : await task();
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

  if (auth) {
    const token = tokenStore.getAccessToken();
    if (token) reqHeaders.set("Authorization", `Bearer ${token}`);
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
    if (newToken) {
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
