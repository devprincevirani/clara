"use client";

import { Search } from "lucide-react";
import { cn } from "@/lib/cn";
import styles from "./search-field.module.css";

type SearchFieldProps = {
  /** Stands in the empty field, and is its name for a screen reader. */
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
};

/** Finds something in a list that is on the page already, while you type. */
export function SearchField({ label, value, onChange, disabled, className }: SearchFieldProps) {
  return (
    <label className={cn(styles.search, className)}>
      <span className="sr-only">{label}</span>
      <Search aria-hidden className="size-6" />
      <input
        type="search"
        autoComplete="off"
        enterKeyHint="search"
        placeholder={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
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
  );
}
