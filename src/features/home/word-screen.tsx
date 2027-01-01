"use client";

import { ArrowLeft, ArrowRight, TriangleAlert, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useState, type CSSProperties } from "react";
import { ingredientPhotos, photos } from "@/config/pictures";
import { factText } from "@/features/ingredients/facts";
import type { ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { useTileWords } from "@/features/pictures/item-picture";
import { Stage } from "@/features/pictures/stage";
import { useFollow } from "@/features/pictures/use-follow";
import { useSwipe } from "@/features/pictures/use-swipe";
import { WordsTile } from "@/features/pictures/words-tile";
import { cn } from "@/lib/cn";
import { useBackCloses } from "@/lib/use-back-closes";
import { ItemTags } from "../scan/result/item-tags";
import { CheckedStatus, SourceLink } from "../scan/result/record-source";
import { useResult } from "../scan/result/result-context";
import { useWarnings } from "../scan/result/use-warnings";
import styles from "./word-screen.module.css";

/** The record of an ingredient, with its photo or else its words in large letters. */
function useLook(item: ResultItem) {
  const tileWords = useTileWords();
  const record = useResult().recordOf(item);
  const photo = record && ingredientPhotos[record.slug];
  const words = record ? tileWords(record, item.labelClass) : item.name;
  return { record, photo, words: photo ? null : words };
}

function Picture({ item }: { item: ResultItem }) {
  const { record, photo } = useLook(item);
  if (photo) return <Stage name={photo.name} />;
  // Only the ground. The words stand above the facts, so they never collide.
  return <WordsTile known={Boolean(record)} words="" />;
}

/** The longest word decides how large the letters can be. */
const longestWord = (words: string) =>
  Math.max(...words.split(/[\s-]+/).map((word) => word.length), 6);

/** The words about one ingredient. With a photo they lie over its lower part. */
function Facts({ item }: { item: ResultItem }) {
  const details = useTranslations("details");
  const pictures = useTranslations("pictures");
  const allergens = useTranslations("result.allergens");
  const { record, photo, words } = useLook(item);
  const { name, otherName } = splitName(useResult().nameOf(item));
  const tinted = photo && photos[photo.name].tinted;
  const warnings = useWarnings()(record);

  return (
    <div
      className={cn(styles.facts, photo ? styles.onPhoto : record && "day")}
      style={{ "--longest": longestWord(words ?? "") } as CSSProperties}
    >
      {words && words !== name ? (
        <p aria-hidden className={styles.words}>
          {words}
        </p>
      ) : null}
      <Dialog.Title className={cn(styles.name, words === name && styles.words)}>
        {name}{" "}
        {otherName ? <span className={styles.otherName}>({otherName})</span> : null}
      </Dialog.Title>
      <ItemTags item={item} />
      <p className={styles.what}>
        {record
          ? factText(record, "WHAT")
          : details(item.status === "group" ? "classOnlyBody" : "unknownBody")}
      </p>
      {warnings.map((warning) => (
        <p key={warning} className={styles.caution}>
          <TriangleAlert aria-hidden className="mt-1 size-4.5 shrink-0" />
          {warning}
        </p>
      ))}
      <div className={styles.small}>
        {item.allergens.length > 0 ? <p>{allergens("always")}</p> : null}
        {photo && photo.shows !== "itself" ? <p>{pictures(photo.shows)}</p> : null}
        {tinted ? <p>{pictures("tinted")}</p> : null}
        {record ? (
          <>
            <p>
              <CheckedStatus record={record} />
            </p>
            {/* The details of a real result name every source. */}
            {record.sources.slice(0, warnings.length > 0 ? undefined : 1).map((source) => (
              <SourceLink key={`${source.url} ${source.section}`} {...source} />
            ))}
          </>
        ) : null}
      </div>
    </div>
  );
}

type WordScreenProps = {
  items: ResultItem[];
  at: number;
  open: boolean;
  /** The word on the page: the food grows out of it and goes back into it. */
  shape: string;
  onMove: (at: number) => void;
  onClose: () => void;
  /** After the food has gone back into its word. */
  onClosed: () => void;
};

function Foods({ items, at, onMove }: Pick<WordScreenProps, "items" | "at" | "onMove">) {
  const t = useTranslations("details");
  const common = useTranslations("common");
  const { nameOf } = useResult();
  const area = useFollow<HTMLDivElement>();
  /** The food that the next one slides over. */
  const [last, setLast] = useState<{ at: number; back: boolean } | null>(null);
  /** The name of the first one is already said when the screen opens. */
  const [moved, setMoved] = useState(false);

  function move(step: 1 | -1) {
    setLast({ at, back: step < 0 });
    setMoved(true);
    onMove((at + step + items.length) % items.length);
  }
  const swipe = useSwipe(
    () => move(1),
    () => move(-1),
  );
  const shown = last && last.at !== at ? [last.at, at] : [at];

  return (
    <div
      ref={area}
      tabIndex={-1}
      data-foods
      className={styles.foods}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}
      {...swipe}
    >
      {shown.map((index) => (
        <div
          key={index}
          className={cn(
            styles.picture,
            shown.length > 1 && index === at && (last?.back ? styles.fromLeft : styles.fromRight),
          )}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setLast(null);
          }}
        >
          <Picture item={items[index]!} />
        </div>
      ))}
      <div className={styles.scroll}>
        <Facts key={at} item={items[at]!} />
      </div>
      <p role="status" className="sr-only">
        {moved ? nameOf(items[at]!) : null}
      </p>
      <Dialog.Close
        aria-label={common("close")}
        className={cn(styles.round, styles.close)}
      >
        <X aria-hidden strokeWidth={2.4} />
      </Dialog.Close>
      <div className={styles.moves}>
        <button
          type="button"
          aria-label={t("previous")}
          onClick={() => move(-1)}
          className={styles.round}
        >
          <ArrowLeft aria-hidden strokeWidth={2.4} />
        </button>
        <button
          type="button"
          aria-label={t("next")}
          onClick={() => move(1)}
          className={styles.round}
        >
          <ArrowRight aria-hidden strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
}

/** One food over the whole screen. */
export function WordScreen({
  items,
  at,
  open,
  shape,
  onMove,
  onClose,
  onClosed,
}: WordScreenProps) {
  useBackCloses(open, onClose);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const { currentTarget } = event;
            if (currentTarget instanceof HTMLElement) {
              currentTarget.querySelector<HTMLElement>("[data-foods]")?.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onClosed();
          }}
          style={{ "--word": shape } as CSSProperties}
          className={cn("night", styles.screen)}
        >
          <Foods items={items} at={at} onMove={onMove} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
