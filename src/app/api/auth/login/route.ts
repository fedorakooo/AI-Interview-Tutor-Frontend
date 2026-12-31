import { NextRequest } from "next/server";
import { createAccessResponse, createErrorResponse, requestBackendToken } from "@/lib/auth/bff-server";
import { loginSchema } from "@/lib/validations/auth";

export async function POST(request: NextRequest) {
  const body = loginSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ detail: "Invalid sign-in details" }, { status: 400 });
  }

  const { username, password, totp_code, recovery_code } = body.data;
  const { response, tokens } = await requestBackendToken("/api/v1/auth/token", {
    username,
    password,
    ...(totp_code ? { totp_code } : {}),
    ...(recovery_code ? { recovery_code } : {}),
  });
  if (!tokens) return createErrorResponse(response);
  return createAccessResponse(tokens);
}
