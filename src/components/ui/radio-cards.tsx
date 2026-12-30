"use client";

import type { ReactNode } from "react";
import { ErrorText } from "./field";
import styles from "./radio-cards.module.css";

type RadioCardsProps<Value extends string> = {
  name: string;
  legend: string;
  options: { value: Value; label: string; hint: string }[];
  /** Null: nothing is chosen yet. */
  value: Value | null;
  onChange: (value: Value) => void;
  error?: string | null;
  /** Stands in the line of the legend, for example a tick. */
  beside?: ReactNode;
  className?: string;
};

/** One choice from two, as two halves of one large box. */
export function RadioCards<Value extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  beside,
  className,
}: RadioCardsProps<Value>) {
  const errorId = `${name}-error`;

  return (
    <fieldset
      aria-describedby={error ? errorId : undefined}
      className={className}
    >
      <legend className="mb-1.5 flex items-center gap-2.5 text-lg font-bold">
        {legend}
        {beside}
      </legend>
      <div
        className={styles.halves}
        data-chosen={options.findIndex((option) => option.value === value)}
        data-wrong={Boolean(error)}
      >
        {options.map((option) => (
          <label key={option.value}>
            <input
              type="radio"
              name={name}
              value={option.value}
              required
              // React resets a form after sending it. "defaultChecked" follows
              // the choice, so a reset cannot take it away.
              defaultChecked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span className={styles.name}>{option.label}</span>
            <span className={styles.hint}>{option.hint}</span>
          </label>
        ))}
      </div>
      {error ? <ErrorText id={errorId}>{error}</ErrorText> : null}
    </fieldset>
  );
}
