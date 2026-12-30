import { useEffect, useEffectEvent } from "react";

/** "1" does the first thing, "2" the second one. Not while somebody types. */
export function useNumberKeys(on: boolean, doThese: (() => void)[]) {
  const press = useEffectEvent((event: KeyboardEvent) => {
    const { target } = event;
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (target instanceof HTMLElement && target.closest("input, textarea, select")) return;
    const action = /^[1-9]$/.test(event.key) ? doThese[Number(event.key) - 1] : undefined;
    if (!action) return;
    event.preventDefault();
    action();
  });

  useEffect(() => {
    if (!on) return;
    const listener = (event: KeyboardEvent) => press(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [on]);
}
