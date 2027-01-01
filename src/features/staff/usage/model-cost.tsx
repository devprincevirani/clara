import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Tag } from "@/components/ui/tag";
import { toSeconds } from "@/features/ai/settings/scale";
import type { ModelUsage } from "@/features/ai/usage";
import { SummaryFold } from "@/features/staff/summary-fold";
import { dollars } from "./money";
import { PriceForm } from "./price-form";
import styles from "./usage.module.css";

const u = (unit: ReactNode) => <small>{unit}</small>;

/** One model: what it cost, how it worked, and its price. */
export function ModelCost({ model, days }: { model: ModelUsage; days: number }) {
  const t = useTranslations("staff.usage.models");
  const states = useTranslations("staff.platform.models");
  const prices = useTranslations("staff.usage.price");
  const format = useFormatter();
  const { id, modelId, platform, inUse, calls, failed, ms, cost, unpriced, price } = model;

  const numbers = [
    [
      t("cost"),
      cost === 0 && unpriced > 0 ? t("unknown") : format.number(cost, dollars(cost)),
    ],
    [t("time"), ms === null ? t("noTime") : t.rich("seconds", { seconds: toSeconds(ms), u })],
    [t("calls"), t.rich("times", { count: calls, u })],
    [t("failed"), t.rich("times", { count: failed, u })],
  ] as const;

  return (
    <li className={styles.model}>
      <div>
        <h3 className="text-[clamp(1.875rem,2.7vw,2.625rem)] leading-none wrap-anywhere">
          {modelId}
        </h3>
        <p className="mt-2.5 text-lg text-ink-soft wrap-anywhere">{platform}</p>
        <p className="mt-3">
          <Tag tone={inUse ? "strong" : "info"}>
            {id === null ? t("removed") : inUse ? states("inUse") : states("notInUse")}
          </Tag>
        </p>
      </div>
      <div>
        {calls > 0 ? (
          <dl className={styles.numbers}>
            {numbers.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-lg">{t("notAsked", { days })}</p>
        )}
        {cost > 0 && unpriced > 0 ? (
          <p className="mt-5">{t("unpriced", { count: unpriced })}</p>
        ) : null}
      </div>
      {id === null ? null : (
        <SummaryFold
          heading="h4"
          title={prices("title")}
          now={
            price
              ? prices("now", {
                  input: format.number(price.input, dollars(price.input)),
                  output: format.number(price.output, dollars(price.output)),
                })
              : prices("none")
          }
          className={styles.price}
        >
          <PriceForm {...model} id={id} />
        </SummaryFold>
      )}
    </li>
  );
}
