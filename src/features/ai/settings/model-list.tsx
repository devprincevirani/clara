import { useTranslations } from "next-intl";
import type { ModelView } from "../repository";
import { blocks } from "./bars";
import { measured, ModelRow } from "./model-row";
import styles from "./platform.module.css";
import { scaleFor } from "./scale";

/** Every model of a platform, with the numbers of its last test. */
export function ModelList({ models }: { models: ModelView[] }) {
  const t = useTranslations("staff.platform.models");
  const numbers = models.map(measured).filter((test) => test !== null);
  const scales = {
    time: scaleFor(numbers.map(({ seconds }) => seconds), 0.5),
    tokens: scaleFor(numbers.map(({ input, output }) => input + output), 100),
  };

  return (
    <>
      <div className={styles.columns}>
        <div>
          <h2 className="text-heading">{t("title")}</h2>
          <p>{t("intro")}</p>
        </div>
        {numbers.length > 0 ? (
          <>
            <div>
              <strong>{t("time")}</strong>
              <p>{t("timeHint")}</p>
            </div>
            <div>
              <strong>{t("tokens")}</strong>
              <p>{t("tokensHint", { block: scales.tokens.max / blocks })}</p>
            </div>
          </>
        ) : null}
      </div>
      {models.some(({ routes }) => routes.length > 0) ? null : (
        <p className="mb-5 mt-1 border-l-4 border-ink pl-3.5 font-bold">{t("none")}</p>
      )}
      <ul>
        {models.map((model) => (
          <ModelRow key={model.id} model={model} scales={scales} />
        ))}
      </ul>
    </>
  );
}
