import { Fragment } from "react";
import styles from "./quote.module.css";

const number = /(\d+(?:[.,]\d+)*)/;

/**
 * The exact words of a source. The numbers that we use too are heavy, so that
 * one look is enough to compare them. All sources are in English.
 */
export function Quote({ quote, text }: { quote: string; text: string }) {
  const ours = new Set(text.split(number).filter((_, place) => place % 2 === 1));
  return (
    <blockquote lang="en" className={styles.quote}>
      “
      {quote.split(number).map((part, place) => (
        <Fragment key={place}>{ours.has(part) ? <b>{part}</b> : part}</Fragment>
      ))}
      ”
    </blockquote>
  );
}
