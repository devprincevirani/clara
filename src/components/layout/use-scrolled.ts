import { useEffect, useState } from "react";

const atTop = { top: true, past: false, down: false };

/** Where the page stands: at its top, past the first screen, or going down. */
export function useScrolled() {
  const [scrolled, setScrolled] = useState(atTop);

  useEffect(() => {
    let last = 0;
    function look() {
      // A phone also scrolls a little past both ends and comes back.
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, end));
      if (y > 0 && Math.abs(y - last) < 6) return;
      const next = { top: y === 0, past: y > window.innerHeight / 2, down: y > last };
      last = y;
      setScrolled((now) =>
        now.top === next.top && now.past === next.past && now.down === next.down ? now : next,
      );
    }
    look();
    window.addEventListener("scroll", look, { passive: true });
    return () => window.removeEventListener("scroll", look);
  }, []);
  return scrolled;
}
