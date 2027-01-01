import { useFormatter, useTranslations } from "next-intl";
import { Photo } from "@/features/pictures/photo";
import { bigTags } from "./big-tags";
import type { Today } from "./load";
import { dollars } from "./money";
import styles from "./usage.module.css";

type NumbersProps = {
  today: Today;
  /** What all models cost together, and the answers without a price. */
  total: { cost: number; unpriced: number };
  days: number;
};

/** The two numbers that an admin comes for: the photos of today, and the cost. */
export function Numbers({ today, total, days }: NumbersProps) {
  const t = useTranslations("staff.usage");
  const format = useFormatter();
  const { photos, limit, isFull } = today;
  const { cost, unpriced } = total;
  const isOff = limit === 0;

  return (
    <section className={`night ${styles.top}`}>
      <Photo name="soy" crop="full" eager />
      <h1>{t("title")}</h1>
      <p className={styles.number}>
        {isOff ? t.rich("off", bigTags) : t.rich("today", { ...bigTags, photos, limit })}
      </p>
      <p className={styles.number}>
        {cost === 0 && unpriced > 0
          ? t.rich("cost.unknown", { ...bigTags, days })
          : t.rich("cost.sum", { ...bigTags, days, cost: format.number(cost, dollars(cost)) })}
      </p>
      <p>
        {isOff
          ? t("offBody", { count: photos })
          : isFull || photos >= limit
            ? t("full")
            : t("left", { count: limit - photos })}
      </p>
      <div>
        <p>{t("cost.estimate")}</p>
        {unpriced > 0 ? (
          <p className="mt-2 border-l-4 border-ink pl-3.5 font-bold">
            {t("cost.unpriced", { count: unpriced })}
          </p>
        ) : null}
      </div>
    </section>
  );
}
