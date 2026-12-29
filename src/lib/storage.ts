/** The browser can refuse every access to a storage, even the reading of `window.localStorage` itself. */
function safeStorage(open: () => Storage) {
  const attempt = <T>(action: (storage: Storage) => T, fallback: T): T => {
    try {
      return action(open());
    } catch {
      return fallback;
    }
  };
  return {
    get: (key: string) => attempt((storage) => storage.getItem(key), null),
    /** Tells whether the value is stored. */
    set: (key: string, value: string) =>
      attempt((storage) => {
        storage.setItem(key, value);
        return true;
      }, false),
    remove: (key: string) => attempt((storage) => storage.removeItem(key), undefined),
  };
}

/** One storage for all tabs. */
export const sharedStorage = safeStorage(() => window.localStorage);
export const tabStorage = safeStorage(() => window.sessionStorage);
