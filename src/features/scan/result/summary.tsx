import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { useResult } from "./result-context";

function Line({ children, more }: { children: ReactNode; more?: string }) {
  return (
    <li className="py-3 text-xl leading-snug">
      {children}
      {more ? <span className="mt-1 block text-body text-ink-soft">{more}</span> : null}
    </li>
  );
}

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
      <ul className="mt-2 divide-y divide-line border-y border-line">
        <Line>{t(result.items.length > 1 ? "first" : "single", { name: first.name })}</Line>
        {sugars.length > 0 ? (
          <Line more={t("sugarAmount")}>{t("sugar", { names: format.list(sugars) })}</Line>
        ) : (
          <Line>{t("noSugar")}</Line>
        )}
        <Line>
          {result.additives.length > 0
            ? t("additives", { count: result.additives.length })
            : t("noAdditives")}
        </Line>
      </ul>
    </section>
  );
}
