import { env } from "@/lib/env";
import { tokenStore } from "@/lib/auth/token-store";

export class AppError extends Error {
  constructor(
    message: string,
    public status: number,
    public errorCode?: string,
  ) {
    super(message);
    this.name = "AppError";
  }
}

let refreshSession: number;
let refreshPromise: Promise<string | null> | null = null;

export async function refreshAccessToken(): Promise<string | null> {
  const session = tokenStore.getSessionId();
  if (!refreshPromise || refreshSession !== session) {
    refreshSession = session;
    refreshPromise = (async () => {
      const res = await fetch("/api/auth/refresh", {
        method: "POST",
        credentials: "same-origin",
      });

      if (!res.ok) return null;

      const data = (await res.json()) as {
        access_token: string;
      };
      return tokenStore.refreshAccessToken(session, data.access_token);
    })().finally(() => {
      if (refreshSession === session) refreshPromise = null;
    });
  }
  return refreshPromise;
}

export function parseError(status: number, body: unknown): AppError {
  if (body && typeof body === "object") {
    const obj = body as Record<string, unknown>;
    if (obj.detail && typeof obj.detail === "object") {
      const detail = obj.detail as { error_code?: string; message?: string };
      return new AppError(
        detail.message ?? "Request failed",
        status,
        detail.error_code,
      );
    }
    if (typeof obj.detail === "string") {
      return new AppError(obj.detail, status, obj.error_code as string | undefined);
    }
  }
  return new AppError("Request failed", status);
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  form?: Record<string, string>;
  retry?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { auth = true, body, form, retry = true, headers, ...init } = options;

  const reqHeaders = new Headers(headers);

  if (form) {
    reqHeaders.set("Content-Type", "application/x-www-form-urlencoded");
  } else if (body !== undefined && !(body instanceof FormData)) {
    reqHeaders.set("Content-Type", "application/json");
  }

  const session = tokenStore.getSessionId();
  const token = auth ? tokenStore.getAccessToken() : null;
  if (token) reqHeaders.set("Authorization", `Bearer ${token}`);

  function checkSession() {
    if (auth && session !== tokenStore.getSessionId()) {
      throw new DOMException("Session changed", "AbortError");
    }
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
  let response = await fetch(url, { ...init, headers: reqHeaders, body: reqBody });

  checkSession();
  if (response.status === 401 && token && retry) {
    const currentToken = tokenStore.getAccessToken();
    const newToken = token === currentToken ? await refreshAccessToken() : currentToken;
    checkSession();
    if (newToken) {
      reqHeaders.set("Authorization", `Bearer ${newToken}`);
      response = await fetch(url, { ...init, headers: reqHeaders, body: reqBody });
    }
  }

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    checkSession();
    throw parseError(response.status, errBody);
  }

  const result = response.status === 204 ? undefined : await response.json();
  checkSession();
  return result as T;
}
