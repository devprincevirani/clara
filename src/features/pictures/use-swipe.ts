import { useRef, type PointerEvent } from "react";

/** Spread the result on the element that is swiped. It needs "touch-pan-y". */
export function useSwipe(onNext: () => void, onPrevious: () => void) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onPointerDown(event: PointerEvent) {
      start.current = { x: event.clientX, y: event.clientY };
    },
    onPointerUp(event: PointerEvent) {
      if (!start.current) return;
      const x = event.clientX - start.current.x;
      const y = event.clientY - start.current.y;
      start.current = null;
      // Clearly sideways, so that scrolling never changes the picture.
      if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y) * 1.4) return;
      if (x < 0) onNext();
      else onPrevious();
    },
    onPointerCancel() {
      start.current = null;
    },
  };
}
