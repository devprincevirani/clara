import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import styles from "./pictures.module.css";

type WordsTileProps = {
  words: string;
  /** We have a record, but no true photo. Not known: the darker grey. */
  known?: boolean;
  className?: string;
};

/**
 * Words instead of a photo. It fills the nearest box that has "relative".
 * Screen readers skip it, because the name also stands beside it.
 */
export function WordsTile({ words, known = false, className }: WordsTileProps) {
  const longest = Math.max(...words.split(/[\s-]+/).map((word) => word.length), 4);

  return (
    <span
      aria-hidden
      className={cn(styles.words, known && styles.known, className)}
      style={{ "--longest": longest } as CSSProperties}
    >
      <span>{words}</span>
    </span>
  );
}
