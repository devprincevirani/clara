import { useTranslations } from "next-intl";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import styles from "./details.module.css";

const inside = (value: number) => Math.min(0.94, Math.max(0.06, value));

const byArrow: Record<string, [number, number]> = {
  ArrowLeft: [-0.04, 0],
  ArrowRight: [0.04, 0],
  ArrowUp: [0, -0.04],
  ArrowDown: [0, 0.04],
};

/** A round glass over the bread. It shows the holes that the gas leaves. */
export function Magnifier() {
  const t = useTranslations("details");
  /** The middle of the glass, as a part of the photo. */
  const [at, setAt] = useState({ x: 0.72, y: 0.46 });
  /** Where in the glass the finger holds it. */
  const hold = useRef<{ x: number; y: number } | null>(null);

  const box = (event: PointerEvent<HTMLElement>) =>
    event.currentTarget.parentElement!.getBoundingClientRect();
  const move = (x: number, y: number) => setAt({ x: inside(x), y: inside(y) });

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    // Moving the glass is not a swipe to the next ingredient.
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const { left, top, width, height } = box(event);
    hold.current = {
      x: event.clientX - left - at.x * width,
      y: event.clientY - top - at.y * height,
    };
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (!hold.current) return;
    const { left, top, width, height } = box(event);
    move(
      (event.clientX - left - hold.current.x) / width,
      (event.clientY - top - hold.current.y) / height,
    );
  }

  function onKeyDown(event: KeyboardEvent) {
    const by = byArrow[event.key];
    if (!by) return;
    event.preventDefault();
    move(at.x + by[0], at.y + by[1]);
  }

  return (
    <button
      type="button"
      aria-label={t("glass")}
      className={styles.glass}
      style={{ "--x": at.x, "--y": at.y } as CSSProperties}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(event) => {
        event.stopPropagation();
        hold.current = null;
      }}
      onPointerCancel={() => {
        hold.current = null;
      }}
      onKeyDown={onKeyDown}
    />
  );
}
