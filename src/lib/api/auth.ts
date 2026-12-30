import { decodeAccessToken } from "@/lib/auth/jwt";
import { withLateLogoutLock, withSessionLock } from "@/lib/auth/session";
import { tokenStore } from "@/lib/auth/token-store";
import type { LoginFormValues } from "@/lib/validations/auth";
import { AppError, NETWORK_ERROR, parseError } from "./client";
import { core, type CoreSchemas } from "./core";

export type AccessTokenResponse = Pick<CoreSchemas["TokenResponse"], "access_token" | "auth_type">;

/** Counts from the start of the request. A login that hangs must not hold the other tabs forever. */
const LOGIN_TIMEOUT_MS = 20_000;
/** A person does not wait longer for a slow refresh. Its late cookie opens nothing until the next login. */
const LOGOUT_TURN_TIMEOUT_MS = 5_000;
/** Longer than the server waits for the Backend, so that its answer can still delete the cookie. */
const LOGOUT_TIMEOUT_MS = 6_000;

export const authApi = {
  signup: (data: CoreSchemas["UserCreateRequest"]) =>
    core.post("/api/v1/auth/signup", { body: data, auth: false }),

  login({ username, password, totp_code, recovery_code }: LoginFormValues) {
    tokenStore.invalidate();
    const openSession = async (): Promise<AccessTokenResponse> => {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          ...(totp_code ? { totp_code } : {}),
          recovery_code,
        }),
        signal: AbortSignal.timeout(LOGIN_TIMEOUT_MS),
      }).catch(() => {
        throw new AppError("The server is not reachable", 0, NETWORK_ERROR);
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
    };
    return withSessionLock(() => withLateLogoutLock(openSession));
  },

  /** Never fails and never hangs: the person leaves this browser even without a network. */
  async logout(): Promise<void> {
    tokenStore.forbidRestoring();
    const request = () =>
      fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        signal: AbortSignal.timeout(LOGOUT_TIMEOUT_MS),
      }).catch(() => undefined);
    // Without its turn the request still goes, because the session must be closed on the server. The next login waits
    // for it, or the late answer would delete the cookie of that login.
    await withSessionLock(request, AbortSignal.timeout(LOGOUT_TURN_TIMEOUT_MS)).catch(() =>
      withLateLogoutLock(request),
    );
    tokenStore.clear();
  },

  requestPasswordReset: (email: string) =>
    core.post("/api/v1/auth/reset-password", { form: { email }, auth: false }),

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
