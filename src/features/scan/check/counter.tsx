import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import styles from "./check.module.css";

/** How many lines still need a look. The number rolls down to 0. */
export function Counter({ left, most }: { left: number; most: number }) {
  const t = useTranslations("check");

  return (
    <p className={styles.counter}>
      <span role="status" className="sr-only">
        {t("toCheck", { count: left })}
      </span>
      <span aria-hidden className={styles.reel}>
        <span style={{ "--left": left } as CSSProperties}>
          {Array.from({ length: most + 1 }, (_, number) => (
            <span key={number}>{number}</span>
          ))}
        </span>
      </span>
      <span aria-hidden className={styles.unit}>
        {t("linesToCheck", { count: left })}
      </span>
    </p>
  );
}
