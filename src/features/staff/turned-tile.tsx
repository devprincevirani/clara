"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useCalm } from "@/lib/use-calm";
import styles from "./start.module.css";

/** Where the tile is on the wall. */
export type Place = { left: number; top: number; width: number; height: number };

type TurnedTileProps = {
  name: string;
  place: Place;
  front: ReactNode;
  back: ReactNode;
  /** The page of the record, where somebody checks or changes it. */
  open: { href: string; label: string };
  closeLabel: string;
  /** "giveFocus" is false when somebody has already gone on to something else. */
  onClosed: (giveFocus: boolean) => void;
};

const gap = 3;

/** So many whole tiles that there is room to read, and no half ones. */
function wholeTiles(one: number, atLeast: number, room: number) {
  let size = one;
  while (size < atLeast && size + gap + one <= room + 1) size += gap + one;
  return size;
}

/** A tile that has turned over and grown, so that its other side can be read. */
export function TurnedTile({
  name,
  place,
  front,
  back,
  open,
  closeLabel,
  onClosed,
}: TurnedTileProps) {
  const card = useRef<HTMLDivElement>(null);
  const moves = useRef<Animation[]>([]);
  const closing = useRef(false);
  const calm = useCalm();

  useLayoutEffect(() => {
    const node = card.current!;
    const wall = node.parentElement!;
    node.style.width = `${wholeTiles(place.width, 290, wall.clientWidth)}px`;
    node.style.minHeight = `${wholeTiles(place.height, 270, wall.clientHeight)}px`;
    const left = Math.min(place.left, wall.clientWidth - node.offsetWidth);
    const top = Math.max(0, Math.min(place.top, wall.clientHeight - node.offsetHeight));
    node.style.left = `${left}px`;
    node.style.top = `${top}px`;

    const timing: KeyframeAnimationOptions = {
      duration: calm ? 0 : 520,
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
      fill: "both",
    };
    moves.current = [
      node.animate(
        {
          transform: [
            `translate(${place.left - left}px, ${place.top - top}px) scale(${place.width / node.offsetWidth}, ${place.height / node.offsetHeight})`,
            "none",
          ],
        },
        timing,
      ),
      node.firstElementChild!.animate(
        { transform: ["rotateY(0deg)", "rotateY(180deg)"] },
        timing,
      ),
    ];
    node.querySelector("a")?.focus({ preventScroll: true });
    node.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" });
    return () => moves.current.forEach((move) => move.cancel());
  }, [place, calm]);

  function close(giveFocus: boolean) {
    if (closing.current) return;
    closing.current = true;
    moves.current.forEach((move) => move.reverse());
    Promise.all(moves.current.map((move) => move.finished)).then(
      () => onClosed(giveFocus),
      // Cancelled, because another tile was opened.
      () => {},
    );
  }

  return (
    <div
      ref={card}
      role="group"
      aria-label={name}
      // Safari gives a pressed link no focus. This keeps it inside the tile,
      // so that the tile does not close before the link opens.
      tabIndex={-1}
      className={styles.card}
      onKeyDown={(event) => event.key === "Escape" && close(true)}
      onBlur={(event) => {
        const inside = event.currentTarget.contains(event.relatedTarget);
        // Another window in front is no reason to close it.
        if (!inside && document.hasFocus()) close(false);
      }}
    >
      <div className={styles.turn}>
        <div aria-hidden className={styles.cardFront}>
          {front}
        </div>
        <div className={styles.cardBack}>
          {back}
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href={open.href}>{open.label}</Link>
            </Button>
            <Button variant="secondary" onClick={() => close(true)}>
              {closeLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
