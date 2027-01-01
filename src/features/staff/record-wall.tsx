"use client";

import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { useCalm } from "@/lib/use-calm";
import { useReady } from "@/lib/use-ready";
import { SearchField } from "./search-field";
import styles from "./start.module.css";
import { searchRecords } from "./unknown/find-records";
import { columnsFor, hasGap } from "./wall-layout";

const kinds = ["all", "food", "additive", "allergen", "unchecked"] as const;
type Kind = (typeof kinds)[number];

/** So many tiles are on a phone at first: full rows, with two or three in each. */
const few = 12;

export type WallTile = {
  slug: string;
  name: string;
  /** Other names on labels, and the number, for the search. */
  names: string[];
  insNumber: string | null;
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

/** Every record as a tile. Find one by its name, or choose a group. A tap opens it. */
export function RecordWall({ tiles, long }: RecordWallProps) {
  const t = useTranslations("staff.wall");
  const calm = useCalm();
  const ready = useReady();
  const [kind, setKind] = useState<Kind>("all");
  const [text, setText] = useState("");
  const [all, setAll] = useState(false);
  const wall = useRef<HTMLUListElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  /** Where every tile was before the last choice. */
  const before = useRef<Map<string, DOMRect> | null>(null);

  const isSearch = text.trim() !== "";
  const shown = searchRecords(
    text,
    tiles.filter((tile) => tile.kinds.includes(kind)),
  );
  // While somebody types, the tiles keep their size.
  const count = isSearch ? tiles.length : shown.length;
  const wide = columnsFor(count, long ? 8 : 5, long ? 2.4 : 1.2);
  const middle = columnsFor(count, 5);
  const small = count > 8 ? 3 : 2;
  const gap = (columns: number) => !isSearch && hasGap(shown.length, columns);

  const items = () => [...(wall.current?.children ?? [])] as HTMLElement[];

  function find(next: string) {
    setText(next);
    // On a phone the keyboard covers the lower half, so what is found moves up.
    if (!isSearch) tools.current?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  }

  function choose(next: Kind) {
    before.current = new Map(
      items().map((item) => [item.dataset.slug!, item.getBoundingClientRect()]),
    );
    setKind(next);
  }

  // The tiles that stay move to their new place, so nobody loses them.
  useLayoutEffect(() => {
    const old = before.current;
    before.current = null;
    if (!old || calm) return;
    for (const item of items()) {
      const from = old.get(item.dataset.slug!);
      const to = item.getBoundingClientRect();
      if (to.width === 0 || to.top > window.innerHeight) continue;
      // A width of 0: it was there, but not on the screen of this phone.
      const moves = from && from.width > 0;
      item.animate(
        moves
          ? {
              transformOrigin: ["0 0", "0 0"],
              transform: [
                `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.width / to.width}, ${from.height / to.height})`,
                "none",
              ],
            }
          : { opacity: [0, 1], transform: ["scale(0.88)", "none"] },
        { duration: moves ? 460 : 300, easing: soft },
      );
    }
  }, [kind, calm]);

  return (
    <section aria-label={t("title")} className={styles.records}>
      <div ref={tools} className={styles.tools}>
        <SearchField
          label={t("search")}
          value={text}
          onChange={find}
          disabled={!ready}
          className={styles.find}
        />
        <Button asChild variant="secondary" className={styles.new}>
          <Link href={site.links.recordNew}>
            <Plus aria-hidden strokeWidth={2.6} className="size-5" />
            {t("new")}
          </Link>
        </Button>
        <div role="group" aria-label={t("choose")} className={styles.choices}>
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
      </div>
      {/* Always there, so that a screen reader hears every change. */}
      <p role="status" className={shown.length === 0 ? styles.none : "sr-only"}>
        {isSearch ? t("found", { count: shown.length }) : shown.length === 0 ? t("none") : null}
      </p>
      <div className={styles.hold}>
        <ul
          ref={wall}
          className={styles.wall}
          data-kind={kind}
          data-search={isSearch}
          data-few={!all && shown.length > few}
          data-gap-wide={gap(wide)}
          data-gap-middle={gap(middle)}
          data-gap-small={gap(small)}
          style={{ "--wide": wide, "--middle": middle, "--small": small } as CSSProperties}
        >
          {shown.map(({ record: { slug, front, back, kinds: groups }, by }) => (
            <li key={slug} data-slug={slug}>
              <Link href={site.links.record(slug)}>
                <span className={styles.turn}>
                  <span className={styles.front}>
                    {front}
                    {by ? <span className={styles.also}>{t("also", { name: by })}</span> : null}
                  </span>
                  {/* Only an extra look with the mouse. The record says all of it. */}
                  <span aria-hidden className={styles.back}>
                    {back}
                  </span>
                </span>
                {groups.includes("unchecked") ? (
                  <span className="sr-only">. {t("notChecked")}</span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
        {shown.length > few ? (
          <div className={styles.more}>
            <Button variant="secondary" aria-expanded={all} onClick={() => setAll(!all)}>
              {all ? t("showFewer") : t("showAll", { count: shown.length })}
            </Button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
