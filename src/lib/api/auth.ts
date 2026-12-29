import { decodeAccessToken } from "@/lib/auth/jwt";
import { withSessionLock } from "@/lib/auth/session";
import { tokenStore } from "@/lib/auth/token-store";
import type { LoginFormValues } from "@/lib/validations/auth";
import { apiRequest, parseError } from "./client";
import { core, type CoreSchemas } from "./core";

export type AccessTokenResponse = Pick<CoreSchemas["TokenResponse"], "access_token" | "auth_type">;

export const authApi = {
  signup: (data: CoreSchemas["UserCreateRequest"]) =>
    core.post("/api/v1/auth/signup", { body: data, auth: false }),

  login({ username, password, totp_code, recovery_code }: LoginFormValues) {
    tokenStore.invalidate();
    return withSessionLock(async (): Promise<AccessTokenResponse> => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, ...(totp_code ? { totp_code } : {}), recovery_code }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw parseError(response.status, body);
      if (
        typeof body?.access_token !== "string" ||
        !decodeAccessToken(body.access_token) ||
        body.auth_type !== "BEARER"
      ) {
        throw parseError(502, null);
      }
      tokenStore.setAccessToken(body.access_token);
      return body;
    });
  },

  logout() {
    tokenStore.invalidate();
    return withSessionLock(async () => {
      try {
        await fetch("/api/auth/logout", { method: "POST", credentials: "same-origin" });
      } catch {
        // Keep automatic restore disabled even if the server could not clear the cookie.
      } finally {
        tokenStore.signOut();
      }
    });
  },

  requestPasswordReset: (email: string) =>
    apiRequest<unknown>("/api/v1/auth/reset-password", {
      method: "POST",
      form: { email },
      auth: false,
    }),

  confirmPasswordReset: (token: string, newPassword: string) =>
    core.post("/api/v1/auth/reset-password/{token}", {
      path: { token },
      body: { new_password: newPassword },
      auth: false,
    }),

  requestEmailVerification: () => core.post("/api/v1/auth/verify-email"),

  confirmEmail: (token: string) =>
    core.post("/api/v1/auth/verify-email/{token}", { path: { token }, auth: false }),
};
