import { useCallback, useSyncExternalStore } from "react";

/** True when the screen or the person fits the query. "first" is for the server. */
export function useMedia(query: string, first: boolean) {
  const subscribe = useCallback(
    (listener: () => void) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", listener);
      return () => media.removeEventListener("change", listener);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => first,
  );
}
