const STORAGE_KEY = "ait_access_token";
// Only an opaque change marker is shared. Each tab keeps its own access token.
const SESSION_KEY = "ait_session";
const SIGNED_OUT = "signed-out";

let accessToken: string | null = null;
let session = new AbortController();
let marker: string | null = null;
const listeners = new Set<() => void>();

function currentMarker() {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return marker;
  }
}

function invalidate() {
  const previous = session;
  session = new AbortController();
  previous.abort();
}

function store(token: string | null) {
  accessToken = token;
  try {
    if (token) {
      sessionStorage.setItem(STORAGE_KEY, token);
      sessionStorage.setItem(SESSION_KEY, marker ?? "");
    } else {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // A browser with storage disabled can still use the in-memory session.
  }
  listeners.forEach((listener) => listener());
}

function changeSession(token: string | null) {
  invalidate();
  marker = token ? crypto.randomUUID() : SIGNED_OUT;
  try {
    localStorage.setItem(SESSION_KEY, marker);
  } catch {
    // In-memory invalidation still protects this tab.
  }
  store(token);
}

function clear() {
  invalidate();
  store(null);
}

if (typeof window !== "undefined") {
  marker = currentMarker();
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (
      raw &&
      !raw.startsWith("{") &&
      marker !== SIGNED_OUT &&
      (sessionStorage.getItem(SESSION_KEY) || null) === marker
    ) {
      accessToken = raw;
    } else {
      store(null);
    }
  } catch {
    accessToken = null;
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== SESSION_KEY || marker === currentMarker()) return;
    marker = currentMarker();
    const signedIn = !!accessToken;
    clear();
    // Discard the previous account's React state, query cache and live sockets.
    if (signedIn) window.location.replace("/login");
  });
}

export const tokenStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getServerSnapshot: () => null,
  getAccessToken: () => accessToken,
  hasTokens: () => !!accessToken,
  sessionSignal: () => session.signal,
  isCurrent: (signal: AbortSignal) => !signal.aborted && marker === currentMarker(),
  canRestore: () => marker !== SIGNED_OUT,
  setAccessToken: (token: string) => changeSession(token),
  rotate: (token: string) => store(token),
  signOut: () => changeSession(null),
  invalidate,
  clear,
};
