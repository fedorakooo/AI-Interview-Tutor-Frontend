import { sharedStorage, tabStorage } from "@/lib/storage";

const STORAGE_KEY = "ait_access_token";
// Only an opaque change marker is shared. Each tab keeps its own access token.
const SESSION_KEY = "ait_session";
const SIGNED_OUT = "signed-out";

/** Why the session of this tab ended without an action in it. */
export type SessionEnd = "signed_out" | "other_session";

let accessToken: string | null = null;
let session = new AbortController();
let marker: string | null = null;
/** The browser did not take the marker, so only this tab knows it. */
let isMarkerPrivate = false;

const listeners = new Set<() => void>();
const endListeners = new Set<(reason: SessionEnd) => void>();

function currentMarker(): string | null {
  return isMarkerPrivate ? marker : sharedStorage.get(SESSION_KEY);
}

function setMarker(value: string): void {
  marker = value;
  isMarkerPrivate = !sharedStorage.set(SESSION_KEY, value);
  if (!isMarkerPrivate || value === SIGNED_OUT) return;
  // A full storage still holds the old mark of a log-out. It would end the new session at the next reload.
  sharedStorage.remove(SESSION_KEY);
  isMarkerPrivate = !sharedStorage.set(SESSION_KEY, value);
}

function invalidate(): void {
  const previous = session;
  session = new AbortController();
  previous.abort();
}

function store(token: string | null): void {
  accessToken = token;
  if (token) {
    tabStorage.set(STORAGE_KEY, token);
    tabStorage.set(SESSION_KEY, marker ?? "");
  } else {
    tabStorage.remove(STORAGE_KEY);
    tabStorage.remove(SESSION_KEY);
  }
  listeners.forEach((listener) => listener());
}

function clear(): void {
  invalidate();
  store(null);
}

function end(reason: SessionEnd): void {
  clear();
  endListeners.forEach((listener) => listener(reason));
}

/** Another tab has logged out or signed in since this one read the marker. */
function endObsoleteSession(): void {
  const current = currentMarker();
  if (marker === current) return;
  marker = current;
  if (accessToken) end(marker === SIGNED_OUT ? "signed_out" : "other_session");
  else clear();
}

if (typeof window !== "undefined") {
  marker = currentMarker();
  const stored = tabStorage.get(STORAGE_KEY);
  // A reload during a log-out and a tab that the browser opens again still have the token of a session that has ended.
  const isCurrentSession =
    marker !== SIGNED_OUT && (tabStorage.get(SESSION_KEY) || null) === marker;
  if (stored && !stored.startsWith("{") && isCurrentSession) accessToken = stored;
  else store(null);

  // The browser sends this event only to the other tabs.
  window.addEventListener("storage", ({ key }) => {
    // The key is null when the whole storage was cleared.
    if (key === SESSION_KEY || key === null) endObsoleteSession();
  });
  // A page that comes back with the button "Back" was asleep and got no events.
  window.addEventListener("pageshow", ({ persisted }) => {
    if (persisted) endObsoleteSession();
  });
}

export const tokenStore = {
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** The listener must leave the page, because the page still shows the data of the previous session. */
  subscribeToEnd(listener: (reason: SessionEnd) => void): () => void {
    endListeners.add(listener);
    return () => endListeners.delete(listener);
  },
  getServerSnapshot: () => null,
  getAccessToken: () => accessToken,
  hasTokens: () => !!accessToken,
  sessionSignal: () => session.signal,
  isCurrent: (signal: AbortSignal) => !signal.aborted && marker === currentMarker(),
  canRestore: () => marker !== SIGNED_OUT,
  setAccessToken(token: string): void {
    invalidate();
    setMarker(crypto.randomUUID());
    store(token);
  },
  /** A new token of the same session. */
  rotate: (token: string) => store(token),
  /**
   * A script cannot delete the refresh cookie, so it survives a log-out that the server did not answer. This mark stops
   * every tab from opening the session again until the next login. The page keeps its token until the log-out is over.
   */
  forbidRestoring(): void {
    invalidate();
    setMarker(SIGNED_OUT);
  },
  invalidate,
  clear,
  end,
};
