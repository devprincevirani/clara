import { flushSync } from "react-dom";

type Moving = {
  /** The same name before and after: the browser moves one into the other. */
  name: string;
  element: Element | null | undefined;
  /** How it moves, see styles/transitions.css. */
  kind: "photo" | "tile" | "late";
};

let forgetNames = () => {};

function giveNames(moving: Moving[]) {
  const elements = moving.flatMap(({ element, name, kind }) => {
    if (!(element instanceof HTMLElement)) return [];
    element.style.setProperty("view-transition-name", name);
    element.style.setProperty("view-transition-class", kind);
    return [element];
  });
  forgetNames = () => {
    for (const { style } of elements) {
      style.removeProperty("view-transition-name");
      style.removeProperty("view-transition-class");
    }
    forgetNames = () => {};
  };
}

/**
 * Changes the page, and the browser moves what "find" returns from its old
 * place to its new one. Without this feature, or when the person asked for
 * less movement, the page only changes.
 */
export function moveWith(find: () => Moving[], change: () => void) {
  if (
    !("startViewTransition" in document) ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    change();
    return;
  }
  forgetNames();
  giveNames(find());
  let ownNames = forgetNames;
  const transition = document.startViewTransition(() => {
    forgetNames();
    flushSync(change);
    giveNames(find());
    ownNames = forgetNames;
  });
  // The next movement can start before this one ends. Then this one only stops,
  // which is no mistake. The next one has its own names.
  transition.ready.catch(() => {});
  void transition.finished.finally(() => {
    if (ownNames === forgetNames) forgetNames();
  });
}

/** Only what is on the screen moves. The rest would cost time for nothing. */
export function isOnScreen(element: Element) {
  const { top, bottom, height } = element.getBoundingClientRect();
  return height > 0 && bottom > 0 && top < window.innerHeight;
}

/** Leaves the page where it is when the middle of the element can be seen. */
export function bringIntoView(element: Element) {
  const { top, height } = element.getBoundingClientRect();
  const middle = top + height / 2;
  if (middle > 0 && middle < window.innerHeight) return;
  element.scrollIntoView({ block: "center", behavior: "instant" });
}
