import { useEffect } from "react";

/** The Navigation API, as far as we use it. Not every browser has it. */
type Navigation = EventTarget;
type NavigateEvent = Event & { navigationType: string };

/**
 * Asks before the text is lost: when the page is closed, when a link is opened
 * in its place, and, where the browser can, for the Back button.
 */
export function useUnsaved(unsaved: boolean, question: string) {
  useEffect(() => {
    if (!unsaved) return;

    const onClose = (event: BeforeUnloadEvent) => event.preventDefault();
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank") return;
      // In a new tab or window. Nothing is lost here.
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      if (link.getAttribute("href")!.startsWith("#") || window.confirm(question)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const onNavigate = (event: Event) => {
      if ((event as NavigateEvent).navigationType !== "traverse" || !event.cancelable) return;
      if (!window.confirm(question)) event.preventDefault();
    };

    const { navigation } = window as Window & { navigation?: Navigation };
    window.addEventListener("beforeunload", onClose);
    // Before the link itself hears it.
    document.addEventListener("click", onClick, true);
    navigation?.addEventListener("navigate", onNavigate);
    return () => {
      window.removeEventListener("beforeunload", onClose);
      document.removeEventListener("click", onClick, true);
      navigation?.removeEventListener("navigate", onNavigate);
    };
  }, [unsaved, question]);
}
