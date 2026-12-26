const STORAGE_KEY = "ait_access_token";
const SIGNED_OUT_KEY = "ait_signed_out";

let accessToken: string | null = null;

const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function hydrateFromStorage(): void {
  if (typeof window === "undefined") return;

  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    if (raw.startsWith("{")) {
      sessionStorage.removeItem(STORAGE_KEY);
      return;
    }
    accessToken = raw;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
  }
}

function persist(access: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(STORAGE_KEY, access);
}

function clearStorage(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(STORAGE_KEY);
}

hydrateFromStorage();

export const tokenStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  getServerSnapshot: () => null,

  getAccessToken: () => accessToken,

  setAccessToken: (access: string) => {
    accessToken = access;
    localStorage.removeItem(SIGNED_OUT_KEY);
    persist(access);
    notify();
  },

  clear: () => {
    accessToken = null;
    clearStorage();
    notify();
  },

  hasTokens: () => !!accessToken,

  /**
   * A script cannot delete the refresh cookie, so it survives a log-out that the server did not answer. This mark stops
   * every tab from opening the session again until the next login.
   */
  forbidRestoring: () => localStorage.setItem(SIGNED_OUT_KEY, "1"),

  canRestore: () => localStorage.getItem(SIGNED_OUT_KEY) === null,
};
