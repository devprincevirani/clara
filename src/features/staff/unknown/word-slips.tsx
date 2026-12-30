"use client";

import { useTranslations } from "next-intl";
import { useState, type CSSProperties, type RefObject } from "react";
import { useFollow } from "@/features/pictures/use-follow";
import { cn } from "@/lib/cn";
import { lineWidths } from "./line-widths";
import styles from "./unknown.module.css";
import type { UnknownWord } from "./words";

/** Where the last slip goes: each answer has its own way. */
export type Way = "named" | "ignored" | "aside" | "back";

type SlipProps = { word: UnknownWord; heading?: RefObject<HTMLHeadingElement | null> };

/** A word, as large as its length and its longest part allow. */
function Slip({ word: { sample, timesSeen }, heading }: SlipProps) {
  const t = useTranslations("staff.unknown");
  const size = Object.fromEntries(
    lineWidths(sample).map((width, index) => [`--line-${index + 1}`, width.toFixed(2)]),
  ) as CSSProperties;

  return (
    <>
      <div className={styles.room}>
        {heading ? (
          <h2 ref={heading} tabIndex={-1} className={styles.word} style={size}>
            {sample}
          </h2>
        ) : (
          <p className={styles.word} style={size}>
            {sample}
          </p>
        )}
      </div>
      <p className={styles.seen}>{t("seen", { count: timesSeen })}</p>
    </>
  );
}

type WordSlipsProps = {
  word: UnknownWord;
  /** The way of the slip that was on top until now. */
  way: Way;
  heading: RefObject<HTMLHeadingElement | null>;
};

/** Paper slips on a stack, one word on each. The answered one leaves. */
export function WordSlips({ word, way, heading }: WordSlipsProps) {
  const stack = useFollow<HTMLDivElement>();
  const [top, setTop] = useState(word);
  const [leaving, setLeaving] = useState<{ word: UnknownWord; way: Way } | null>(null);
  const [came, setCame] = useState(false);

  if (top.id !== word.id) {
    setTop(word);
    setCame(true);
    // A slip that comes back lies down on the last one.
    setLeaving(way === "back" ? null : { word: top, way });
  }

  return (
    <div ref={stack} className={styles.stack}>
      <i aria-hidden className={cn(styles.paper, styles.lowest)} />
      <i aria-hidden className={cn(styles.paper, styles.lower)} />
      <div
        key={word.id}
        className={cn(
          styles.paper,
          styles.slip,
          came && (way === "back" ? styles.returns : styles.comes),
        )}
      >
        <Slip word={word} heading={heading} />
      </div>
      {leaving ? (
        <div
          key={`${leaving.word.id} leaves`}
          aria-hidden
          className={cn(styles.paper, styles.slip, styles.leaves, styles[leaving.way])}
          onAnimationEnd={() => setLeaving(null)}
        >
          <Slip word={leaving.word} />
        </div>
      ) : null}
    </div>
  );
}
