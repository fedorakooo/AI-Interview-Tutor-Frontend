import { NextRequest, NextResponse } from "next/server";
import { refreshCookie, revokeRefreshToken } from "@/lib/auth/bff-server";

/** The person always leaves this browser. `revoked` tells whether the Backend has closed the session as well. */
export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(refreshCookie.name)?.value;
  const revoked = refreshToken ? await revokeRefreshToken(refreshToken) : true;

  const response = NextResponse.json({ revoked });
  response.cookies.set(refreshCookie.name, "", { ...refreshCookie.options, maxAge: 0 });
  return response;
}
