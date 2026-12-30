"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { useReady } from "@/lib/use-ready";
import styles from "./unknown.module.css";
import type { UnknownWord } from "./words";

type WordListProps = {
  words: UnknownWord[];
  /** The id of the word on the slip. */
  at: string;
  onChoose: (id: string) => void;
};

/** Every word that waits, so that staff may take another one first. */
export function WordList({ words, at, onChoose }: WordListProps) {
  const t = useTranslations("staff.unknown");
  const ready = useReady();
  const area = useRef<HTMLDivElement>(null);

  // Beside the slip the list scrolls by itself. Below it, the page stays.
  useEffect(() => {
    const box = area.current;
    const row = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !row || box.scrollHeight <= box.clientHeight) return;
    const above = row.offsetTop - box.scrollTop;
    if (above < 0 || above + row.offsetHeight > box.clientHeight) {
      box.scrollTo({ top: row.offsetTop - box.clientHeight / 3 });
    }
  }, [at]);

  return (
    <section ref={area} aria-labelledby="all-words" className={styles.list}>
      <h2 id="all-words" className={styles.listTitle}>
        {t("list")}
      </h2>
      <ol>
        {words.map(({ id, sample, timesSeen }) => (
          <li key={id}>
            <button
              type="button"
              disabled={!ready}
              aria-current={id === at ? "true" : undefined}
              onClick={() => onChoose(id)}
            >
              <span>{sample}</span> <span>{t("times", { count: timesSeen })}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
