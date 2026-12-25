/** A minimal key-value store that never throws. */
export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
}

/**
 * Wraps Web Storage. Reading `window.localStorage` can itself throw (blocked
 * storage) and writing can throw (quota, some private modes), so the storage is
 * looked up inside the `try` on every call. Failures mean a preference is not
 * remembered, which is not worth interrupting the app for.
 */
export function createSafeStore(getStorage: () => Storage): KeyValueStore {
  return {
    get(key) {
      try {
        return getStorage().getItem(key);
      } catch {
        return null;
      }
    },
    set(key, value) {
      try {
        getStorage().setItem(key, value);
      } catch {
        // Ignored on purpose; see above.
      }
    },
  };
}
