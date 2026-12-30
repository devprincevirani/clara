import { useEffect, useRef } from "react";

/**
 * The layers of a photo follow the mouse or the finger, softly. Put the ref on
 * the area that listens. Everything inside reads --mx and --my, from -1 to 1.
 */
export function useFollow<T extends HTMLElement>() {
  const area = useRef<T>(null);

  useEffect(() => {
    const element = area.current;
    if (!element) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const goal = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;

    const step = () => {
      now.x += (goal.x - now.x) * 0.09;
      now.y += (goal.y - now.y) * 0.09;
      element.style.setProperty("--mx", now.x.toFixed(3));
      element.style.setProperty("--my", now.y.toFixed(3));
      const left = Math.abs(goal.x - now.x) + Math.abs(goal.y - now.y);
      frame = left > 0.004 ? requestAnimationFrame(step) : 0;
    };
    const move = (event: PointerEvent) => {
      const box = element.getBoundingClientRect();
      goal.x = ((event.clientX - box.left) / box.width) * 2 - 1;
      goal.y = ((event.clientY - box.top) / box.height) * 2 - 1;
      frame ||= requestAnimationFrame(step);
    };

    element.addEventListener("pointermove", move);
    return () => {
      element.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return area;
}
