import { decodeAccessToken } from "@/lib/auth/jwt";
import { sharedStorage, tabStorage } from "@/lib/storage";

const STORAGE_KEY = "ait_access_token";
const SIGNED_OUT_KEY = "ait_signed_out";
/** The id of the person whose session this browser has. The other tabs notice when it changes. */
const OWNER_KEY = "ait_session_owner";

/** Why the session of this tab ended without an action in it. */
export type SessionEnd = "signed_out" | "other_person";

let accessToken = readStoredToken();
/** The mark of a log-out when the storage did not take it. */
let isMarkedInMemory = false;
let generation = 0;

const listeners = new Set<() => void>();
const endListeners = new Set<(reason: SessionEnd) => void>();

function notify(): void {
  listeners.forEach((listener) => listener());
}

function readStoredToken(): string | null {
  const stored = tabStorage.get(STORAGE_KEY);
  if (!stored?.startsWith("{")) return stored || null;
  tabStorage.remove(STORAGE_KEY);
  return null;
}

function forgetToken(): void {
  accessToken = null;
  tabStorage.remove(STORAGE_KEY);
}

export const tokenStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },

  /** The listener must leave the page, because the page still shows the data of the previous person. */
  subscribeToEnd(listener: (reason: SessionEnd) => void): () => void {
    endListeners.add(listener);
    return () => endListeners.delete(listener);
  },

  getServerSnapshot: () => null,

  getAccessToken: () => accessToken,

  setAccessToken: (access: string) => {
    accessToken = access;
    isMarkedInMemory = false;
    sharedStorage.remove(SIGNED_OUT_KEY);
    const owner = decodeAccessToken(access)?.id;
    if (owner) sharedStorage.set(OWNER_KEY, owner);
    tabStorage.set(STORAGE_KEY, access);
    notify();
  },

  clear: () => {
    forgetToken();
    notify();
  },

  end: (reason: SessionEnd) => {
    forgetToken();
    endListeners.forEach((listener) => listener(reason));
    notify();
  },

  hasTokens: () => !!accessToken,

  /** A login or a log-out starts a new generation. The answer to an older refresh is worth nothing then. */
  getGeneration: () => generation,
  startGeneration: () => {
    generation += 1;
  },

  /**
   * A script cannot delete the refresh cookie, so it survives a log-out that the server did not answer. This mark stops
   * every tab from opening the session again until the next login.
   */
  forbidRestoring: () => {
    isMarkedInMemory = !sharedStorage.set(SIGNED_OUT_KEY, "1");
  },

  canRestore: () => !isMarkedInMemory && sharedStorage.get(SIGNED_OUT_KEY) === null,
};

/** The browser sends this event only to the other tabs. */
function handleOtherTab({ key, newValue }: StorageEvent): void {
  if (!accessToken || newValue === null) return;
  if (key === SIGNED_OUT_KEY && !tokenStore.canRestore()) {
    tokenStore.end("signed_out");
  } else if (key === OWNER_KEY && newValue !== decodeAccessToken(accessToken)?.id) {
    tokenStore.end("other_person");
  }
}

if (typeof window !== "undefined") window.addEventListener("storage", handleOtherTab);
