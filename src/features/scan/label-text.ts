import { useSyncExternalStore } from "react";

const key = "clara.label-text";
const listeners = new Set<() => void>();
/** Used when the browser does not allow storage. */
let memory: string | null = null;

function read(): string | null {
  try {
    return sessionStorage.getItem(key) ?? memory;
  } catch {
    return memory;
  }
}

/**
 * Remembers the list in this browser tab, so reloading and going back work.
 * It is gone when the tab is closed, and it is never part of the address.
 */
export function saveLabelText(text: string) {
  memory = text;
  try {
    sessionStorage.setItem(key, text);
  } catch {
    // The text stays in memory.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The saved list, null when there is none, undefined while the page loads. */
export function useLabelText(): string | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}

/** Replaces one name in the list, also when it is spread over two lines. */
export function replaceName(text: string, from: string, to: string) {
  const words = from
    .split(/\s+/)
    .map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return text.replace(new RegExp(words.join("\\s+")), () => to);
}
