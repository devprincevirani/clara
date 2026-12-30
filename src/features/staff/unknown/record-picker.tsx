"use client";

import { Check, Search, TriangleAlert, X } from "lucide-react";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ErrorText } from "@/components/ui/field";
import { Tag } from "@/components/ui/tag";
import { cn } from "@/lib/cn";
import { useBackCloses } from "@/lib/use-back-closes";
import { useCalm } from "@/lib/use-calm";
import { searchRecords, similarRecords } from "./find-records";
import styles from "./picker.module.css";
import type { UnknownWord } from "./words";

export type PickerRecord = {
  slug: string;
  name: string;
  /** The other names on labels. */
  names: string[];
  insNumber: string | null;
  explanation: string;
  /** In words, for example "Milk". */
  allergens: string[];
  isChecked: boolean;
  /** The photo or the job, with the name. Made on the server. */
  tile: ReactNode;
};

type Shown = { record: PickerRecord; by: string | null };

type PickerProps = {
  word: UnknownWord;
  records: PickerRecord[];
  busy: boolean;
  /** The other record that already has this name. */
  taken: string | null;
  /** For the case that no record is the same thing. */
  writeLink: string;
  onPick: (record: PickerRecord) => void;
};

function Picker({ word: now, records, busy, taken, writeLink, onPick }: PickerProps) {
  const t = useTranslations("staff.unknown.picker");
  const common = useTranslations("common");
  const calm = useCalm();
  // The next word comes while this screen still closes.
  const [{ sample: word }] = useState(now);
  const [text, setText] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const found: Shown[] = searchRecords(text, records);
  const near = text.trim() ? [] : similarRecords(word, records);
  const groups = [
    { title: t("similar"), shown: near.map((record): Shown => ({ record, by: null })) },
    {
      title: text.trim()
        ? t("found", { count: found.length })
        : t(near.length > 0 ? "others" : "all"),
      shown: found.filter(({ record }) => !near.includes(record)),
    },
  ];
  // What is not on the screen cannot be the answer.
  const record = found.find((one) => one.record.slug === picked)?.record;

  return (
    <form
      className={styles.picker}
      onSubmit={(event) => {
        event.preventDefault();
        if (record && !busy) onPick(record);
      }}
    >
      <div className={styles.head}>
        <Dialog.Title className={styles.title} data-long={word.length > 28}>
          {t("title", { word })}
        </Dialog.Title>
        <p className={styles.only}>
          <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t("only")}
        </p>
        <label className={styles.search}>
          <span className="sr-only">{t("search")}</span>
          <Search aria-hidden className="size-6" />
          <input
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder={t("search")}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              // Enter ends the typing. It never gives an answer.
              if (event.key !== "Enter") return;
              event.preventDefault();
              if (event.currentTarget.matches(":focus") && navigator.maxTouchPoints > 0) {
                event.currentTarget.blur();
              }
            }}
          />
        </label>
      </div>

      <fieldset className={styles.records}>
        <legend className="sr-only">{t("records")}</legend>
        <p role="status" className="sr-only">
          {text.trim() ? t("found", { count: found.length }) : null}
        </p>
        {groups.map(({ title, shown }, place) =>
          place === 0 && shown.length === 0 ? null : (
            <section key={place}>
              <h3 className={styles.group}>{title}</h3>
              <ul className={styles.tiles}>
                {shown.map(({ record: { slug, tile }, by }) => (
                  <li key={slug}>
                    <label>
                      <input
                        type="radio"
                        name="record"
                        value={slug}
                        checked={slug === picked}
                        onChange={(event) => {
                          setPicked(slug);
                          event.currentTarget.closest("li")?.scrollIntoView({
                            block: "nearest",
                            behavior: calm ? "auto" : "smooth",
                          });
                        }}
                      />
                      {tile}
                      {by ? <span className={styles.by}>{t("also", { name: by })}</span> : null}
                      <Check aria-hidden strokeWidth={3.4} className={styles.tick} />
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          ),
        )}
        {found.length === 0 ? (
          <Button asChild variant="secondary" className={styles.none}>
            <Link href={writeLink}>{t("write")}</Link>
          </Button>
        ) : null}
      </fieldset>

      {record ? (
        <div className={cn("day", styles.answer)}>
          <div key={record.slug} className={styles.about}>
            <p role="status" className={styles.question}>
              {t("question", { word, name: record.name })}
            </p>
            <p>{record.explanation}</p>
            {record.names.length > 0 ? (
              <p className={styles.names}>{t("names", { names: record.names.join(", ") })}</p>
            ) : null}
            {record.allergens.length > 0 ? (
              <p>
                {record.allergens.map((name) => (
                  <Tag key={name} tone="notice">
                    {name}
                  </Tag>
                ))}{" "}
                {t("allergen", { word })}
              </p>
            ) : null}
            {record.isChecked ? <p>{t("again", { name: record.name })}</p> : null}
          </div>
          {taken ? <ErrorText>{t("taken", { word, name: taken })}</ErrorText> : null}
          <Button type="submit" size="large" aria-disabled={busy} className={styles.yes}>
            {busy ? t("pending") : t("yes")}
          </Button>
        </div>
      ) : null}
      <Dialog.Close aria-label={common("close")} className={styles.close}>
        <X aria-hidden strokeWidth={2.4} />
      </Dialog.Close>
    </form>
  );
}

type RecordPickerProps = PickerProps & {
  open: boolean;
  onClose: () => void;
  onClosed: () => void;
};

/** All records over the whole screen. The person says which one it is. */
export function RecordPicker({ open, onClose, onClosed, ...picker }: RecordPickerProps) {
  const content = useRef<HTMLDivElement>(null);
  useBackCloses(open, onClose);

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay />
        <Dialog.Content
          ref={content}
          aria-describedby={undefined}
          tabIndex={-1}
          className={`night ${styles.screen}`}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            // On a phone the keyboard would hide the photos.
            const withKeys = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
            const search = content.current?.querySelector<HTMLElement>("input");
            (withKeys && search ? search : content.current)?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            onClosed();
          }}
        >
          <Picker {...picker} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
