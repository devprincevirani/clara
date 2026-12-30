import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** False until our code runs in the browser. Before that a form cannot work. */
export function useReady() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
