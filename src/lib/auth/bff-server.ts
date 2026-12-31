import { NextResponse } from "next/server";
import type { CoreSchemas } from "@/lib/api/core";
import type { paths } from "@/lib/contracts/platform-core";

type TokenResponse = CoreSchemas["TokenResponse"];

const REFRESH_COOKIE = "ait_refresh";

/**
 * Shorter than the page waits, so the page gets this answer and not a cut connection. Long enough for a slow Backend,
 * because it takes a refresh token only once.
 */
export const REFRESH_TIMEOUT_MS = 10_000;
const REVOKE_ATTEMPTS = 2;
const REVOKE_TIMEOUT_MS = 2_000;
const REVOKE_PAUSE_MS = 500;

function buildBackendUrl(path: keyof paths): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!baseUrl) throw new Error("NEXT_PUBLIC_API_BASE_URL is not configured");
  return new URL(path, baseUrl).toString();
}

export const refreshCookie = {
  name: REFRESH_COOKIE,
  options: {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  },
};

function postForm(
  path: keyof paths,
  fields: Record<string, string>,
  signal?: AbortSignal,
): Promise<Response> {
  return fetch(buildBackendUrl(path), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(fields),
    cache: "no-store",
    signal,
  });
}

/** Whether the refresh token is certainly dead. A rate limit or an outage gets one more attempt. */
export async function revokeRefreshToken(refreshToken: string): Promise<boolean> {
  for (let attempt = 1; ; attempt += 1) {
    const response = await postForm(
      "/api/v1/auth/logout",
      { refresh_token: refreshToken },
      AbortSignal.timeout(REVOKE_TIMEOUT_MS),
    ).catch(() => null);
    // 401 means that the token did not work any more.
    if (response?.ok || response?.status === 401) return true;
    const isTemporary = !response || response.status === 429 || response.status >= 500;
    if (!isTemporary || attempt === REVOKE_ATTEMPTS) {
      console.warn("The refresh token was not revoked", response?.status ?? "no answer");
      return false;
    }
    await new Promise((resolve) => setTimeout(resolve, REVOKE_PAUSE_MS));
  }
}

export async function requestBackendToken(
  path: keyof paths,
  fields: Record<string, string>,
  signal?: AbortSignal,
): Promise<{ response: Response; tokens: TokenResponse | null }> {
  const response = await postForm(path, fields, signal);
  const tokens = response.ok ? ((await response.json()) as TokenResponse) : null;
  return { response, tokens };
}

export async function createErrorResponse(response: Response): Promise<NextResponse> {
  const body = await response.json().catch(() => ({ detail: "Authentication request failed" }));
  return NextResponse.json(body, { status: response.status });
}

export function createAccessResponse(tokens: TokenResponse): NextResponse {
  const response = NextResponse.json({
    access_token: tokens.access_token,
    auth_type: tokens.auth_type,
  });
  response.cookies.set(refreshCookie.name, tokens.refresh_token, refreshCookie.options);
  return response;
}
