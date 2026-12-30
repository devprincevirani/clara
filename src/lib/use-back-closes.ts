import { useEffect, useEffectEvent } from "react";

const marker = "claraScreen";
let removal: ReturnType<typeof setTimeout> | undefined;

/** The page may have moved while the screen was open, and then it stays there. */
function scrollByItself(on: boolean) {
  window.history.scrollRestoration = on ? "auto" : "manual";
}

/**
 * While "open", the Back button of the browser or the phone closes the screen
 * that lies over the page, and does not leave the page.
 */
export function useBackCloses(open: boolean, close: () => void) {
  const onBack = useEffectEvent(close);

  useEffect(() => {
    if (!open) return;
    // React runs effects twice while we develop. Then the entry is still there.
    if (removal) {
      clearTimeout(removal);
      removal = undefined;
    } else {
      scrollByItself(false);
      // Next.js adds its own data to this entry, so its router keeps working.
      window.history.pushState({ [marker]: true }, "");
    }
    const address = window.location.href;
    let wentBack = false;
    const listener = () => {
      wentBack = true;
      requestAnimationFrame(() => scrollByItself(true));
      onBack();
    };
    window.addEventListener("popstate", listener);

    return () => {
      window.removeEventListener("popstate", listener);
      if (wentBack) return;
      // Closed with a button: take our extra entry away again. A link to
      // another page has made a new entry, and that one stays.
      removal = setTimeout(() => {
        removal = undefined;
        // Next.js drops our mark when a server action refreshes the page.
        const isOurs =
          window.history.state?.[marker] || window.location.href === address;
        if (!isOurs) return scrollByItself(true);
        const done = () => requestAnimationFrame(() => scrollByItself(true));
        window.addEventListener("popstate", done, { once: true });
        window.history.back();
      }, 0);
    };
  }, [open]);
}
