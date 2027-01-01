import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FactKind, IngredientFact } from "@/features/ingredients/result";
import { Quote } from "@/features/scan/result/quote";
import styles from "./pairs.module.css";

/** The same titles as on the page of a shopper. */
const titles = {
  WHAT: "whatItIs",
  WHY: "whyUsed",
  CAUTION: "caution",
  AVOID: "avoid",
  EFFECT: "effects",
  LIMIT: "limit",
} as const satisfies Record<FactKind, string>;

/**
 * What AI wrote beside the exact words of the source, part by part. To check a
 * record, a person only reads from left to right.
 */
export function FactPairs({ facts }: { facts: IngredientFact[] }) {
  const t = useTranslations("staff.record");
  const details = useTranslations("details");

  return (
    <section className={styles.pairs}>
      <h2 className="text-heading">{t("pairsTitle")}</h2>
      <p className={styles.intro}>{t("pairsIntro")}</p>
      <ul>
        {facts.map(({ kind, who, text, quote, source }) => (
          <li key={`${kind} ${who} ${text}`} className="day">
            <h3>{details(titles[kind])}</h3>
            <div className={styles.ours}>
              <small>{t("claraSays")}</small>
              {who ? <strong>{who}</strong> : null}
              <p>{text}</p>
            </div>
            <div className={styles.theirs}>
              <small>{t("sourceSays")}</small>
              {quote ? <Quote quote={quote} text={text} /> : null}
              {source ? (
                <a href={source.url} target="_blank" rel="noreferrer">
                  {source.publisher}, {source.section}
                  <ArrowUpRight aria-hidden />
                  <span className="sr-only"> ({t("newTab")})</span>
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
