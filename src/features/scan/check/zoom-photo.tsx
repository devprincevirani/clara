"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/cn";
import styles from "./check.module.css";
import {
  moveBy,
  placePhoto,
  startView,
  zoomAt,
  type PhotoView,
  type Size,
} from "./photo-place";

/** Null as long as the shopper has not moved the photo. */
export type SetPhotoView = (change: (view: PhotoView | null) => PhotoView | null) => void;

type ZoomPhotoProps = {
  url: string;
  view: PhotoView | null;
  onView: SetPhotoView;
  className?: string;
  /** More buttons over the photo. */
  children?: ReactNode;
};

type Point = { x: number; y: number };
const step = 1.6;

/**
 * The photo of the shopper, large enough to read: two fingers, the wheel with
 * Ctrl, the buttons or the keyboard zoom, and a finger or the mouse moves it.
 */
export function ZoomPhoto({ url, view, onView, className, children }: ZoomPhotoProps) {
  const t = useTranslations("check");
  const pane = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState<Size | null>(null);
  const [frame, setFrame] = useState<Size | null>(null);
  /** Buttons and taps zoom smoothly. Under a finger it must follow at once. */
  const [soft, setSoft] = useState(false);
  const fingers = useRef(new Map<number, Point>());
  const moved = useRef(0);

  function change(next: (view: PhotoView, photo: Size, frame: Size) => PhotoView | null) {
    if (!photo || !frame) return;
    onView((now) => next(now ?? startView(photo, frame), photo, frame));
  }
  const now = photo && frame && (view ?? startView(photo, frame));
  const place = now && placePhoto(now, photo, frame);
  /** The size with zoom 1. The rest is a scale, so that zooming stays smooth. */
  const whole = now && placePhoto({ ...now, zoom: 1 }, photo, frame);
  const canMove =
    place && frame && (place.width > frame.width + 1 || place.height > frame.height + 1);

  function zoom(factor: number, point?: Point) {
    change((now, photo, frame) =>
      zoomAt(now, factor, point ?? { x: frame.width / 2, y: frame.height / 2 }, photo, frame),
    );
  }
  function softZoom(factor: number) {
    setSoft(true);
    zoom(factor);
  }

  useEffect(() => {
    const element = pane.current;
    if (!element) return;
    const sized = new ResizeObserver(() =>
      setFrame({ width: element.clientWidth, height: element.clientHeight }),
    );
    sized.observe(element);
    return () => sized.disconnect();
  }, []);

  // Two fingers on a trackpad arrive as a wheel with Ctrl. The wheel alone
  // still scrolls the page.
  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    setSoft(false);
    zoom(Math.exp(-event.deltaY * 0.01), inPane(event));
  });
  useEffect(() => {
    const element = pane.current;
    const listener = (event: WheelEvent) => onWheel(event);
    // React cannot stop the browser from zooming the page here.
    element?.addEventListener("wheel", listener, { passive: false });
    return () => element?.removeEventListener("wheel", listener);
  }, []);

  function inPane({ clientX, clientY }: { clientX: number; clientY: number }): Point {
    const box = pane.current!.getBoundingClientRect();
    return { x: clientX - box.left, y: clientY - box.top };
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    if (fingers.current.size === 0) moved.current = 0;
    fingers.current.set(event.pointerId, inPane(event));
    event.currentTarget.setPointerCapture(event.pointerId);
    setSoft(false);
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const before = fingers.current.get(event.pointerId);
    if (!before) return;
    const now = inPane(event);
    const by = { x: now.x - before.x, y: now.y - before.y };
    const other = [...fingers.current].find(([id]) => id !== event.pointerId)?.[1];
    fingers.current.set(event.pointerId, now);
    moved.current += Math.abs(by.x) + Math.abs(by.y);

    if (other) {
      const gap = (point: Point) => Math.hypot(point.x - other.x, point.y - other.y);
      const middle = { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 };
      zoom(gap(now) / Math.max(1, gap(before)), middle);
      change((view, photo, frame) =>
        moveBy(view, { x: by.x / 2, y: by.y / 2 }, photo, frame),
      );
    } else if (moved.current > 5) {
      change((view, photo, frame) => moveBy(view, by, photo, frame));
    }
  }
  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    const known = fingers.current.delete(event.pointerId);
    if (!known || event.type !== "pointerup" || moved.current > 5) return;
    // A tap goes close to that point, and the next tap goes back.
    const point = inPane(event);
    setSoft(true);
    change((view, photo, frame) =>
      view.zoom > startView(photo, frame).zoom * 1.4
        ? null
        : zoomAt(view, 2.4, point, photo, frame),
    );
  }

  function onKeyDown(event: KeyboardEvent) {
    const by = 60;
    const moves: Record<string, Point> = {
      ArrowLeft: { x: by, y: 0 },
      ArrowRight: { x: -by, y: 0 },
      ArrowUp: { x: 0, y: by },
      ArrowDown: { x: 0, y: -by },
    };
    const move = moves[event.key];
    if (move && canMove) {
      event.preventDefault();
      setSoft(true);
      change((view, photo, frame) => moveBy(view, move, photo, frame));
    }
    if (event.key === "+" || event.key === "=") softZoom(step);
    if (event.key === "-") softZoom(1 / step);
  }

  return (
    <div className={cn(styles.photo, className)}>
      <div
        ref={pane}
        data-label-photo
        tabIndex={0}
        role="group"
        aria-label={t("photoKeys")}
        className={cn(styles.pane, canMove && styles.canMove)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo in this tab, not a file on our server */}
        <img
          src={url}
          alt={t("photo")}
          draggable={false}
          onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
            setPhoto({ width: naturalWidth, height: naturalHeight })
          }
          className={cn(soft && styles.soft)}
          style={
            place && whole
              ? {
                  objectFit: "fill",
                  width: whole.width,
                  height: whole.height,
                  transform: `translate(${place.left}px, ${place.top}px) scale(${place.width / whole.width})`,
                }
              : undefined
          }
        />
      </div>
      <div className={styles.tools}>
        {children}
        <button type="button" aria-label={t("shrink")} onClick={() => softZoom(1 / step)}>
          <Minus aria-hidden strokeWidth={2.6} />
        </button>
        <button type="button" aria-label={t("enlarge")} onClick={() => softZoom(step)}>
          <Plus aria-hidden strokeWidth={2.6} />
        </button>
      </div>
    </div>
  );
}
