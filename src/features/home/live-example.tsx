"use client";

import { useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import type { LabelResult } from "@/features/ingredients/result";
import { cn } from "@/lib/cn";
import { labelRuns } from "../scan/label-segments";
import { createResultContext, ResultContext } from "../scan/result/result-context";
import styles from "./home.module.css";
import { WordScreen } from "./word-screen";

/** Where a word stands on the screen, as the shape the food grows out of. */
function shapeOf(word: HTMLElement) {
  const { top, right, bottom, left } = word.getClientRects()[0]!;
  const { innerWidth, innerHeight } = window;
  return `inset(${top}px ${innerWidth - right}px ${innerHeight - bottom}px ${left}px round 10px)`;
}

/** A label that already works on the home page: each word opens into its food. */
export function LiveExample({ result }: { result: LabelResult }) {
  const t = useTranslations("home.example");
  const { runs, items } = useMemo(() => {
    const runs = labelRuns(result.items);
    return { runs, items: runs.flatMap(({ item }) => (item ? [item] : [])) };
  }, [result]);
  const words = useRef(new Map<string, HTMLButtonElement>());
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [shape, setShape] = useState("inset(0)");

  const context = useMemo(() => createResultContext(result, null, () => {}), [result]);
  const wordAt = () => words.current.get(items[at]!.key);

  return (
    <ResultContext value={context}>
      <section aria-labelledby="example-title" className={styles.example}>
        <div className="mb-1.5 flex flex-wrap items-baseline gap-x-3">
          <h2 id="example-title" className="text-body tracking-normal [font-stretch:100%]">
            {t("title")}
          </h2>
          <p className="text-ink-soft">{t("note")}</p>
        </div>
        <p className={styles.words}>
          {runs.map(({ item, before, text, after }, index) =>
            item ? (
              <button
                key={index}
                ref={(element) => {
                  if (element) words.current.set(item.key, element);
                  return () => {
                    words.current.delete(item.key);
                  };
                }}
                type="button"
                aria-haspopup="dialog"
                onClick={(event) => {
                  setShape(shapeOf(event.currentTarget));
                  setAt(items.indexOf(item));
                  setOpen(true);
                }}
                className={cn(styles.word, item.status !== "matched" && styles.unknown)}
              >
                {/* Brackets and commas stay with their word at the end of a line. */}
                <span aria-hidden>{before}</span>
                <span>{text}</span>
                <span aria-hidden>{after}</span>
              </button>
            ) : (
              <span key={index}>{text}</span>
            ),
          )}
        </p>
        <p className={styles.sentence}>
          {result.statements.map(({ text }) => `${text}.`).join(" ")}
        </p>
      </section>
      <WordScreen
        items={items}
        at={at}
        open={open}
        shape={shape}
        onMove={setAt}
        onClose={() => {
          const word = wordAt();
          // The food goes back into its word, so the word must be in view.
          word?.scrollIntoView({ block: "nearest" });
          if (word) setShape(shapeOf(word));
          setOpen(false);
        }}
        onClosed={() => {
          // Not when the shopper has already gone on to something else.
          if (document.activeElement !== document.body) return;
          wordAt()?.focus({ preventScroll: true });
        }}
      />
    </ResultContext>
  );
}
