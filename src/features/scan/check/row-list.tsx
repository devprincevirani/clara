"use client";

import { Plus, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { cn } from "@/lib/cn";
import styles from "./check.module.css";

export type Row = {
  id: number;
  text: string;
  /** Hard to read, and nobody has looked at it yet. */
  unclear: boolean;
  /** Taken away, but it can come back. */
  removed: boolean;
};

let lastId = 0;
export const newRow = (text = "", unclear = false): Row => ({
  id: ++lastId,
  text,
  unclear,
  removed: false,
});

/** The place of a row in its list, as people count. Removed rows have none. */
export const numberOf = (rows: Row[], row: Row) =>
  rows.filter((other) => !other.removed).indexOf(row) + 1;

/** Finds the row again when the card with its text closes. */
export const rowElementId = (row: Row) => `row-${row.id}`;

type RowListProps = {
  title: string;
  /** Shown when there are no rows. */
  empty?: string;
  rows: Row[];
  onChange: (rows: Row[]) => void;
  /** Opens the card for a row that was hard to read. */
  onCheck: (row: Row) => void;
  /** The name of a row for a screen reader. */
  label: (number: number) => string;
  add: string;
  placeholder?: string;
};

/** Lines of the label that can be corrected, removed and added. */
export function RowList({
  title,
  empty,
  rows,
  onChange,
  onCheck,
  label,
  add,
  placeholder,
}: RowListProps) {
  const t = useTranslations("check");
  const addButton = useRef<HTMLButtonElement>(null);
  /** The row that gets the keyboard when it appears. */
  const next = useRef<number>(null);

  const focusNext = (row: Row) => (element: HTMLElement | null) => {
    if (!element || next.current !== row.id) return;
    next.current = null;
    element.focus();
  };
  const change = (row: Row, now: Partial<Row>) =>
    onChange(rows.map((other) => (other.id === row.id ? { ...row, ...now } : other)));

  function addRow(after: Row | undefined) {
    const row = newRow();
    next.current = row.id;
    const place = after ? rows.indexOf(after) + 1 : rows.length;
    onChange(rows.toSpliced(place, 0, row));
  }
  function remove(row: Row) {
    if (row.text.trim()) {
      next.current = row.id;
      return change(row, { removed: true });
    }
    onChange(rows.filter((other) => other.id !== row.id));
    addButton.current?.focus();
  }

  return (
    <section>
      <h2 className={styles.heading}>{title}</h2>
      {rows.every((row) => row.removed) && empty ? (
        <p className="mb-3 text-ink-soft">{empty}</p>
      ) : null}
      <ol className={styles.rows}>
        {rows.map((row) => {
          if (row.removed) {
            return (
              <li key={row.id} className={cn(styles.row, styles.removed)}>
                <span>{t("removed", { name: row.text })}</span>
                <button
                  ref={focusNext(row)}
                  type="button"
                  aria-label={t("undoRemove", { name: row.text })}
                  onClick={() => {
                    next.current = row.id;
                    change(row, { removed: false });
                  }}
                  className={styles.link}
                >
                  {t("undo")}
                </button>
              </li>
            );
          }
          const number = numberOf(rows, row);
          const hintId = `${rowElementId(row)}-hint`;
          return (
            <li
              key={row.id}
              id={rowElementId(row)}
              className={cn(styles.row, row.unclear && styles.unclear)}
            >
              <span aria-hidden className={styles.number}>
                {number}
              </span>
              <textarea
                ref={focusNext(row)}
                rows={Math.max(1, Math.ceil(row.text.length / 30))}
                value={row.text}
                placeholder={placeholder}
                aria-label={label(number)}
                aria-describedby={row.unclear ? hintId : undefined}
                autoComplete="off"
                spellCheck={false}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  addRow(row);
                }}
                // A corrected row has been looked at.
                onChange={(event) =>
                  change(row, { text: event.target.value, unclear: false })
                }
              />
              <button
                type="button"
                aria-label={row.text ? t("remove", { name: row.text }) : t("removeEmpty")}
                onClick={() => remove(row)}
                className={styles.remove}
              >
                <X aria-hidden className="size-5" />
              </button>
              {row.unclear ? (
                <div className={styles.ask}>
                  <span id={hintId}>{t("unclear")}</span>
                  <button
                    type="button"
                    data-check
                    aria-label={t("checkRow", { name: row.text })}
                    onClick={() => onCheck(row)}
                    className={styles.link}
                  >
                    {t("check")}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <button
        ref={addButton}
        type="button"
        onClick={() => addRow(undefined)}
        className={cn(styles.link, "mt-1")}
      >
        <Plus aria-hidden strokeWidth={2.8} className="size-5" />
        {add}
      </button>
    </section>
  );
}
