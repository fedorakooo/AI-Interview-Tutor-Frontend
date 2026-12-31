import { NextRequest, NextResponse } from "next/server";
import {
  createAccessResponse,
  createErrorResponse,
  REFRESH_TIMEOUT_MS,
  refreshCookie,
  requestBackendToken,
} from "@/lib/auth/bff-server";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(refreshCookie.name)?.value;
  if (!refreshToken) {
    return NextResponse.json({ detail: "Refresh session is missing" }, { status: 401 });
  }

  const answer = await requestBackendToken(
    "/api/v1/auth/refresh",
    { refresh_token: refreshToken },
    AbortSignal.timeout(REFRESH_TIMEOUT_MS),
  ).catch(() => null);
  if (!answer) {
    console.warn("The Backend did not answer to a refresh of a session");
    return NextResponse.json({ detail: "The session cannot be renewed now" }, { status: 504 });
  }
  const { response, tokens } = answer;
  if (!tokens) {
    const error = await createErrorResponse(response);
    // An outage or a rate limit must not sign the person out.
    if (response.status === 401 || response.status === 403) {
      error.cookies.set(refreshCookie.name, "", { ...refreshCookie.options, maxAge: 0 });
    }
    return error;
  }
  return createAccessResponse(tokens);
}
