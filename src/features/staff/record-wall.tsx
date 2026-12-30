"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { site } from "@/config/site";
import { useCalm } from "@/lib/use-calm";
import styles from "./start.module.css";
import { TurnedTile, type Place } from "./turned-tile";
import { columnsFor, hasGap } from "./wall-layout";

const kinds = ["all", "food", "additive", "allergen", "unchecked"] as const;
type Kind = (typeof kinds)[number];

export type WallTile = {
  id: string;
  slug: string;
  name: string;
  kinds: Kind[];
  front: ReactNode;
  back: ReactNode;
};

type RecordWallProps = {
  tiles: WallTile[];
  /** A long wall gets the whole width, so it may have more columns. */
  long: boolean;
};

const soft = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** Every record as a tile. Choose a group, or turn a tile over to read it. */
export function RecordWall({ tiles, long }: RecordWallProps) {
  const t = useTranslations("staff.wall");
  const calm = useCalm();
  const [kind, setKind] = useState<Kind>("all");
  const [open, setOpen] = useState<{ id: string; place: Place } | null>(null);
  const wall = useRef<HTMLUListElement>(null);
  /** Where every tile was before the last choice. */
  const before = useRef<Map<string, DOMRect> | null>(null);
  /** The tile that gets the focus back after it is closed. */
  const focusNext = useRef<string | null>(null);

  const shown = tiles.filter((tile) => tile.kinds.includes(kind));
  const wide = columnsFor(shown.length, long ? 8 : 5, long ? 2.4 : 1.2);
  const middle = columnsFor(shown.length, 5);
  const small = shown.length > 8 ? 3 : 2;

  const items = () => [...(wall.current?.children ?? [])] as HTMLElement[];

  function choose(next: Kind) {
    before.current = new Map(
      items().map((item) => [item.dataset.id!, item.getBoundingClientRect()]),
    );
    setOpen(null);
    setKind(next);
  }

  // The tiles that stay move to their new place, so nobody loses them.
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || calm) return;
    for (const item of items()) {
      const from = old.get(item.dataset.id!);
      const to = item.getBoundingClientRect();
      if (to.top > window.innerHeight) continue;
      item.animate(
        from
          ? {
              transformOrigin: ["0 0", "0 0"],
              transform: [
                `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`,
                "none",
              ],
            }
          : { opacity: [0, 1], transform: ["scale(0.88)", "none"] },
        { duration: from ? 460 : 300, easing: soft },
      );
    }
  }, [kind, calm]);

  // The tile is hidden while its other side is open, so its focus comes after.
  useLayoutEffect(() => {
    if (open || !focusNext.current) return;
    items()
      .find(({ dataset }) => dataset.id === focusNext.current)
      ?.querySelector("button")
      ?.focus({ preventScroll: true });
    focusNext.current = null;
  }, [open]);

  function turn(id: string, tile: HTMLElement) {
    const from = tile.getBoundingClientRect();
    const all = wall.current!.getBoundingClientRect();
    setOpen({
      id,
      place: {
        left: from.left - all.left,
        top: from.top - all.top,
        width: from.width,
        height: from.height,
      },
    });
  }

  const turned = shown.find(({ id }) => id === open?.id);
  return (
    <section aria-label={t("title")} className={styles.records}>
      <div className={styles.choices}>
        <div role="group" aria-label={t("choose")}>
          {kinds.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === kind}
              onClick={() => choose(value)}
            >
              {t(`kinds.${value}`)}{" "}
              <span>{tiles.filter((tile) => tile.kinds.includes(value)).length}</span>
            </button>
          ))}
        </div>
        <Link href={site.links.recordNew}>
          <Plus aria-hidden strokeWidth={2.6} />
          {t("new")}
        </Link>
      </div>
      {shown.length === 0 ? <p className={styles.none}>{t("none")}</p> : null}
      <div className={styles.hold}>
        <ul
          ref={wall}
          className={styles.wall}
          data-kind={kind}
          data-gap-wide={hasGap(shown.length, wide)}
          data-gap-middle={hasGap(shown.length, middle)}
          data-gap-small={hasGap(shown.length, small)}
          style={{ "--wide": wide, "--middle": middle, "--small": small } as CSSProperties}
        >
          {shown.map(({ id, front, kinds: groups }) => (
            <li key={id} data-id={id} data-turned={id === open?.id}>
              <button
                type="button"
                aria-expanded={id === open?.id}
                onClick={(event) => turn(id, event.currentTarget)}
              >
                {front}
                {groups.includes("unchecked") ? (
                  <span className="sr-only">. {t("notChecked")}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
        {open && turned ? (
          <TurnedTile
            key={open.id}
            name={turned.name}
            place={open.place}
            front={turned.front}
            back={turned.back}
            open={{ href: site.links.record(turned.slug), label: t("open") }}
            closeLabel={t("turnBack")}
            onClosed={(giveFocus) => {
              if (giveFocus) focusNext.current = open.id;
              setOpen((now) => (now?.id === open.id ? null : now));
            }}
          />
        ) : null}
      </div>
    </section>
  );
}
