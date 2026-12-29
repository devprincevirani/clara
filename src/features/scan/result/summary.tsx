import { useFormatter, useTranslations } from "next-intl";
import { useResult } from "./result-context";

/** Three lines made from the records and the order of the label. */
export function Summary() {
  const t = useTranslations("result.summary");
  const format = useFormatter();
  const { result, itemAt, nameOf } = useResult();
  const first = result.items[0]!;
  const sugars = result.addedSugars.map((key) => nameOf(itemAt(key)));

  return (
    <section>
      <h2 className="text-2xl font-bold">{t("title")}</h2>
      <ul className="mt-3 space-y-2 text-xl leading-snug">
        <li>
          {t(result.items.length > 1 ? "first" : "single", { name: first.name })}
        </li>
        <li>
          {sugars.length > 0
            ? t("sugar", { names: format.list(sugars) })
            : t("noSugar")}
        </li>
        <li>
          {result.additives.length > 0
            ? t("additives", { count: result.additives.length })
            : t("noAdditives")}
        </li>
      </ul>
    </section>
  );
}
