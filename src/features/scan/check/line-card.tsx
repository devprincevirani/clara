"use client";

import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useBackCloses } from "@/lib/use-back-closes";
import styles from "./check.module.css";
import { Counter } from "./counter";
import type { PhotoView } from "./photo-place";
import { ZoomPhoto, type SetPhotoView } from "./zoom-photo";

type LineCardProps = {
  open: boolean;
  /** Changes with every line, so that each one starts with its own text. */
  line: number;
  text: string;
  /** For example "Ingredient 3". */
  name: string;
  left: number;
  most: number;
  photoUrl: string | null;
  view: PhotoView | null;
  onView: SetPhotoView;
  /** The row on the page, where the card comes from and goes back to. */
  row: () => HTMLElement | null;
  onRight: (text: string) => void;
  onLater: () => void;
  onClosed: () => void;
};

/** Tells the card how far its row is away, for the way in and the way back. */
function measure(card: HTMLElement | null, row: HTMLElement | null) {
  if (!card || !row) return;
  const from = row.getBoundingClientRect();
  const to = {
    x: card.offsetLeft + card.offsetWidth / 2,
    y: card.offsetTop + card.offsetHeight / 2,
  };
  card.style.setProperty("--x", `${from.left + from.width / 2 - to.x}px`);
  card.style.setProperty("--y", `${from.top + from.height / 2 - to.y}px`);
  card.style.setProperty("--size", `${from.width / card.offsetWidth}`);
}

type LineProps = Pick<LineCardProps, "text" | "name" | "onRight" | "onLater">;

function Line({ text, name, onRight, onLater }: LineProps) {
  const t = useTranslations("check");
  const field = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState(text);

  useEffect(() => {
    // On a phone the keyboard would hide the photo. There it comes with a tap.
    if (!window.matchMedia("(pointer: fine)").matches) return;
    field.current?.focus();
    field.current?.setSelectionRange(-1, -1);
  }, []);

  return (
    <form
      noValidate
      className={styles.line}
      onSubmit={(event) => {
        event.preventDefault();
        onRight(value);
      }}
    >
      <textarea
        ref={field}
        rows={Math.max(1, Math.ceil(value.length / 24))}
        value={value}
        aria-label={name}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        enterKeyHint="done"
        onChange={(event) => setValue(event.target.value.replace(/\n/g, " "))}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          onRight(value);
        }}
      />
      <div className={styles.answers}>
        <Button type="submit" size="large">
          {t("right")}
        </Button>
        <Button variant="secondary" size="large" onClick={onLater}>
          {t("later")}
        </Button>
      </div>
    </form>
  );
}

/** A line that was hard to read comes to the front, below the photo. */
export function LineCard({
  open,
  line,
  text,
  name,
  left,
  most,
  photoUrl,
  view,
  onView,
  row,
  onRight,
  onLater,
  onClosed,
}: LineCardProps) {
  const t = useTranslations("check");
  const card = useRef<HTMLDivElement>(null);
  useBackCloses(open, onLater);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onLater()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.veil} />
        <Dialog.Content
          ref={(element) => {
            card.current = element;
            measure(element, row());
          }}
          aria-describedby="line-card-hint"
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            // Only when no field has taken the keyboard, see above.
            event.preventDefault();
            card.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onClosed();
          }}
          className={styles.card}
        >
          <div className={styles.cardHead}>
            <Dialog.Title className={styles.cardTitle}>{t("cardTitle")}</Dialog.Title>
            <Counter left={left} most={most} />
            <p id="line-card-hint">{t("cardHint")}</p>
          </div>
          {photoUrl ? (
            <ZoomPhoto
              url={photoUrl}
              view={view}
              onView={onView}
              className={styles.cardPhoto}
            />
          ) : null}
          <Line key={line} text={text} name={name} onRight={onRight} onLater={onLater} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
