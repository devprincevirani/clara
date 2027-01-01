import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { ModelUsage } from "@/features/ai/usage";
import { ModelCost } from "./model-cost";
import styles from "./usage.module.css";

type ModelsProps = { models: ModelUsage[]; days: number };

/** What each model cost, how it worked, and its price. */
export function Models({ models, days }: ModelsProps) {
  const t = useTranslations("staff.usage.models");

  return (
    <section className={`day ${styles.models}`}>
      <h2>{models.length > 0 ? t("title") : t("none")}</h2>
      <p className="mt-2 max-w-prose text-lg leading-snug text-ink-soft">
        {models.length > 0 ? t("body") : t("noneBody")}
      </p>
      {models.length > 0 ? (
        <ul className="mt-5">
          {models.map((model) => (
            <ModelCost key={`${model.platform} ${model.modelId}`} model={model} days={days} />
          ))}
        </ul>
      ) : (
        <Button asChild size="large" className="mt-6 max-sm:w-full">
          <Link href={site.links.aiSettings}>{t("open")}</Link>
        </Button>
      )}
    </section>
  );
}
