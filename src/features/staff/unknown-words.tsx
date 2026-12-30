import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { Overview } from "./overview";
import styles from "./start.module.css";

type UnknownWordsProps = Overview["unknown"] & {
  /** Every record is checked, so these words are the main thing to do. */
  isMain: boolean;
};

/** Words from labels without a record. Each one leads to its three answers. */
export function UnknownWords({ count, words, isMain }: UnknownWordsProps) {
  const t = useTranslations("staff.home.unknown");

  return (
    <section className={styles.unknown}>
      <h2 className={styles.factTitle}>{t("title", { count })}</h2>
      {words.length > 0 ? (
        <>
          <ol className={styles.words}>
            {words.map(({ id, word, times }) => (
              <li key={id}>
                <Link href={`${site.links.unknownWords}?word=${id}`}>
                  <span>{word}</span> <span>{t("times", { count: times })}</span>
                </Link>
              </li>
            ))}
          </ol>
          <Button
            asChild
            size={isMain ? "large" : "normal"}
            variant={isMain ? "primary" : "secondary"}
            className="mt-4 max-sm:w-full"
          >
            <Link href={site.links.unknownWords}>{t("answer")}</Link>
          </Button>
        </>
      ) : (
        <p className="mt-2 text-ink-soft">{t("empty")}</p>
      )}
    </section>
  );
}
