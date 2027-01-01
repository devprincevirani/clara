import { useFormatter, useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { ModelUsage } from "@/features/ai/usage";
import { bigTags } from "./big-tags";
import { ModelCost } from "./model-cost";
import { dollars } from "./money";
import styles from "./usage.module.css";

type CostsProps = {
  models: ModelUsage[];
  /** What all of them cost together, and the answers without a price. */
  total: { cost: number; unpriced: number };
  days: number;
};

/** What reading photos cost: first in total, then for each model. */
export function Costs({ models, total, days }: CostsProps) {
  const t = useTranslations("staff.usage");
  const format = useFormatter();
  const { cost, unpriced } = total;

  return (
    <section className={`day ${styles.costs}`}>
      <div className={styles.sum}>
        <h2 className={styles.number}>
          {cost === 0 && unpriced > 0
            ? t.rich("cost.unknown", { ...bigTags, days })
            : t.rich("cost.sum", { ...bigTags, days, cost: format.number(cost, dollars(cost)) })}
        </h2>
        <div className={styles.beside}>
          <p>{t("cost.estimate")}</p>
          {unpriced > 0 ? (
            <p className="border-l-4 border-ink pl-3.5 font-bold">
              {t("cost.unpriced", { count: unpriced })}
            </p>
          ) : null}
        </div>
      </div>
      <h2>{models.length > 0 ? t("models.title") : t("models.none")}</h2>
      <p className="mt-3 max-w-prose text-lg text-ink-soft">
        {models.length > 0 ? t("models.body") : t("models.noneBody")}
      </p>
      {models.length > 0 ? (
        <ul className={styles.models}>
          {models.map((model) => (
            <ModelCost key={`${model.platform} ${model.modelId}`} model={model} days={days} />
          ))}
        </ul>
      ) : (
        <Button asChild size="large" className="mt-6 max-sm:w-full">
          <Link href={site.links.aiSettings}>{t("models.open")}</Link>
        </Button>
      )}
    </section>
  );
}
