import { useSyncExternalStore } from "react";

/**
 * Remembers one value for this browser tab, so going back works. With a key it
 * also survives a reload. It is gone when the tab is closed.
 */
export function createTabStore<Value>(key?: string) {
  const listeners = new Set<() => void>();
  /** undefined: not read from the browser yet. */
  let value: Value | null | undefined;

  function read(): Value | null {
    if (value !== undefined) return value;
    value = null;
    try {
      const saved = key ? sessionStorage.getItem(key) : null;
      if (saved) value = JSON.parse(saved) as Value;
    } catch {
      // The browser does not allow storage. The value stays in memory.
    }
    return value;
  }

  function save(next: Value | null) {
    value = next;
    try {
      if (key && next === null) sessionStorage.removeItem(key);
      else if (key) sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      // See above.
    }
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    save,
    /** The value, null when there is none, undefined while the page loads. */
    use: (): Value | null | undefined =>
      useSyncExternalStore(subscribe, read, () => undefined),
  };
}
