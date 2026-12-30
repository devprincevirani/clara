"use client";

import { Plus, TriangleAlert, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export type Row = { id: number; text: string; unclear: boolean };

let lastId = 0;
export const newRow = (text = "", unclear = false): Row => ({
  id: ++lastId,
  text,
  unclear,
});

type RowListProps = {
  title: string;
  /** Shown when there are no rows. */
  empty?: string;
  rows: Row[];
  onChange: (rows: Row[]) => void;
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
  label,
  add,
  placeholder,
}: RowListProps) {
  const t = useTranslations("check");
  const addButton = useRef<HTMLButtonElement>(null);
  /** The row that was just added gets the cursor. */
  const added = useRef<number>(null);

  function addRow() {
    const row = newRow();
    added.current = row.id;
    onChange([...rows, row]);
  }

  return (
    <section>
      <h2 className="text-2xl font-bold">{title}</h2>
      {rows.length === 0 && empty ? (
        <p className="mt-2 text-ink-soft">{empty}</p>
      ) : null}
      <ol className="mt-3 space-y-2">
        {rows.map((row, index) => {
          const hintId = `row-${row.id}-hint`;
          return (
            <li key={row.id}>
              <div className="flex items-start gap-1">
                <textarea
                  ref={(element) => {
                    if (element && added.current === row.id) {
                      added.current = null;
                      element.focus();
                    }
                  }}
                  rows={Math.max(1, Math.ceil(row.text.length / 30))}
                  value={row.text}
                  placeholder={placeholder}
                  aria-label={label(index + 1)}
                  aria-describedby={row.unclear ? hintId : undefined}
                  autoComplete="off"
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    addRow();
                  }}
                  onChange={(event) =>
                    // A corrected row has been looked at.
                    onChange(
                      rows.map((other) =>
                        other.id === row.id
                          ? { ...row, text: event.target.value, unclear: false }
                          : other,
                      ),
                    )
                  }
                  className={cn(
                    "field-sizing-content block min-h-touch min-w-0 flex-1 resize-none rounded-control border border-control bg-paper px-3 py-2",
                    row.unclear && "border-2 border-notice-line bg-notice",
                  )}
                />
                <button
                  type="button"
                  aria-label={
                    row.text ? t("remove", { name: row.text }) : t("removeEmpty")
                  }
                  onClick={() => {
                    onChange(rows.filter((other) => other.id !== row.id));
                    addButton.current?.focus();
                  }}
                  className="inline-flex size-touch shrink-0 items-center justify-center rounded-control text-ink-soft hover:bg-surface hover:text-ink"
                >
                  <X aria-hidden className="size-5" />
                </button>
              </div>
              {row.unclear ? (
                <p
                  id={hintId}
                  className="mt-1 flex gap-2 text-base font-semibold text-notice-ink"
                >
                  <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0" />
                  {t("unclear")}
                </p>
              ) : null}
            </li>
          );
        })}
      </ol>
      <Button ref={addButton} variant="secondary" onClick={addRow} className="mt-3">
        <Plus aria-hidden className="size-5" />
        {add}
      </Button>
    </section>
  );
}
