import { tokenStore } from "@/lib/auth/token-store";
import { AppError, NETWORK_ERROR, parseError, withRefreshLock } from "./client";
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

  async login(username: string, password: string): Promise<AccessTokenResponse> {
    tokenStore.startGeneration();
    // A refresh that is still running would write the cookie of the previous person over the new one.
    const response = await withRefreshLock(() =>
      fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
        signal: AbortSignal.timeout(LOGIN_TIMEOUT_MS),
      }),
    ).catch(() => {
      throw new AppError("The server is not reachable", 0, NETWORK_ERROR);
    });
    if (!response.ok) {
      const errBody = await response.json().catch(() => ({}));
      throw parseError(response.status, errBody);
    }
    return response.json() as Promise<AccessTokenResponse>;
  },

  /** Never fails and never hangs: the person leaves this browser even without a network. */
  async logout(): Promise<void> {
    tokenStore.startGeneration();
    tokenStore.forbidRestoring();
    const request = () =>
      fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        signal: AbortSignal.timeout(LOGOUT_TIMEOUT_MS),
      }).catch(() => undefined);
    // Without its turn the request still goes, because the session must be closed on the server.
    await withRefreshLock(request, AbortSignal.timeout(LOGOUT_TURN_TIMEOUT_MS)).catch(request);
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
