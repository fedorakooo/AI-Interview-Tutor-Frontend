import { refreshAccessToken } from "@/lib/auth/session";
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
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new AppError("The server is not reachable", 0, NETWORK_ERROR);
  }
}

const CODE_CHECKS = [
  "/api/v1/auth/mfa/verify",
  "/api/v1/auth/mfa/replacement/verify",
  "/api/v1/auth/mfa/recovery-codes",
];

/** A wrong authenticator code also gives 401. Never repeat it: only a request with a dead token was not checked yet. */
async function isTokenRefused(path: string, response: Response): Promise<boolean> {
  if (!CODE_CHECKS.includes(path)) return true;
  const { errorCode } = parseError(
    401,
    await response
      .clone()
      .json()
      .catch(() => null),
  );
  return errorCode === "TOKEN_EXPIRED" || errorCode === "INVALID_TOKEN";
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { auth = true, body, form, headers, ...init } = options;

  const session = tokenStore.sessionSignal();
  function checkSession() {
    if (auth && !tokenStore.isCurrent(session)) {
      throw new AppError("Your session changed. Please try again.", 401, "SESSION_CHANGED");
    }
  }
  checkSession();
  const reqHeaders = new Headers(headers);

  if (form) {
    reqHeaders.set("Content-Type", "application/x-www-form-urlencoded");
  } else if (body !== undefined && !(body instanceof FormData)) {
    reqHeaders.set("Content-Type", "application/json");
  }

  const token = auth ? tokenStore.getAccessToken() : null;
  if (token) reqHeaders.set("Authorization", `Bearer ${token}`);

  let reqBody: BodyInit | undefined;
  if (form) {
    reqBody = new URLSearchParams(form);
  } else if (body instanceof FormData) {
    reqBody = body;
  } else if (body !== undefined) {
    reqBody = JSON.stringify(body);
  }

  const url = `${env.NEXT_PUBLIC_API_BASE_URL}${path}`;
  const signal =
    auth && init.signal ? AbortSignal.any([session, init.signal]) : auth ? session : init.signal;
  const request = () => send(url, { ...init, signal, headers: reqHeaders, body: reqBody });
  let response = await request();
  checkSession();

  if (response.status === 401 && token && (await isTokenRefused(path, response))) {
    const newToken = await refreshAccessToken();
    checkSession();
    // The session can still be alive: the refresh failed for a moment. A 401 would sign the person out.
    if (!newToken && tokenStore.hasTokens()) {
      throw new AppError("The session cannot be renewed now", 503);
    }
    if (newToken) {
      reqHeaders.set("Authorization", `Bearer ${newToken}`);
      response = await request();
      checkSession();
    }
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    checkSession();
    throw parseError(response.status, errBody);
  }

  if (response.status === 204) return undefined as T;
  const result = await response.json();
  checkSession();
  return result as T;
}
