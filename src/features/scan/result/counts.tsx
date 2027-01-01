import { useTranslations } from "next-intl";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { FilteredItems } from "./filters";
import styles from "./result.module.css";

const lines = ["all", "check", "warnings", "additives", "sugar", "looking", "unknown"] as const;

/** The title of the page: what is on this label, in numbers. */
export function Counts({ items }: { items: FilteredItems }) {
  const t = useTranslations("result.counts");
  // "0 additives" would sound like a fact about the food. We only know that we
  // did not recognise one.
  const shown = lines.filter((name) => items[name].length > 0);
  const missing =
    items.additives.length > 0
      ? items.sugar.length > 0
        ? null
        : "noSugar"
      : items.sugar.length > 0
        ? "noAdditives"
        : "neither";

  return (
    <div className={styles.counts} style={{ "--lines": shown.length } as CSSProperties}>
      <h1>
        {shown.map((name) => (
          <Fragment key={name}>
            <span className={name === "check" ? styles.look : undefined}>
              {t.rich(name, {
                count: items[name].length,
                n: (number: ReactNode) => <b>{number}</b>,
              })}
            </span>{" "}
          </Fragment>
        ))}
      </h1>
      {missing ? <p className="text-ink-soft">{t(missing)}</p> : null}
    </div>
  );
}
