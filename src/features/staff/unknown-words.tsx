import { useTranslations } from "next-intl";
import type { Overview } from "./overview";
import styles from "./start.module.css";

/** Words from labels without a record. The next records to write. */
export function UnknownWords({ count, words }: Overview["unknown"]) {
  const t = useTranslations("staff.home.unknown");

  return (
    <section className={styles.unknown}>
      <h2 className={styles.factTitle}>{t("title", { count })}</h2>
      <p className="mt-2 text-ink-soft">{count > 0 ? t("mostSeen") : t("empty")}</p>
      {words.length > 0 ? (
        <ol className={styles.words}>
          {words.map(({ word, times }) => (
            <li key={word}>
              <span>{word}</span> <span>{t("times", { count: times })}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}
