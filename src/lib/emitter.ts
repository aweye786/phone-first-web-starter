/** A small publish/subscribe list used by the theme and install controllers. */
export function createEmitter() {
  const listeners = new Set<() => void>();

  return {
    /** Returns a function that removes the listener. */
    subscribe: (listener: () => void): (() => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emit: (): void => {
      for (const listener of listeners) listener();
    },
  };
}
