const STORAGE_KEY = "ait_access_token";

let sessionId = 0;
let accessToken = readToken();

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function readToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw?.startsWith("{")) return raw;
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage may be disabled by the browser.
  }
  return null;
}

function updateToken(token: string | null): void {
  accessToken = token;
  try {
    if (token) sessionStorage.setItem(STORAGE_KEY, token);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Keep subscribers in sync even when persistence is unavailable.
  }
  notify();
}

export const tokenStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  // During hydration the browser session is still unknown.
  getServerSnapshot: () => undefined,

  getAccessToken: () => accessToken,

  getSessionId: () => sessionId,

  setAccessToken(access: string) {
    sessionId++;
    updateToken(access);
  },

  refreshAccessToken(session: number, access: string) {
    if (session !== sessionId) return null;
    updateToken(access);
    return access;
  },

  clear() {
    sessionId++;
    updateToken(null);
  },

  hasTokens: () => !!accessToken,
};
