import { useFormatter, useTranslations } from "next-intl";
import { factsOf } from "@/features/ingredients/facts";
import type { FactKind, IngredientDetails, IngredientFact } from "@/features/ingredients/result";
import styles from "./details.module.css";
import { Limit } from "./limit";
import { Fact, Proof, Said } from "./said";
import looks from "./warnings.module.css";

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Groups with the same advice from the same page are read together. */
function sameAdvice(facts: IngredientFact[]) {
  const together = new Map<string, IngredientFact[]>();
  for (const fact of facts) {
    const key = `${fact.text} ${fact.source?.url}`;
    together.set(key, [...(together.get(key) ?? []), fact]);
  }
  return [...together.values()];
}

/** With these parts on the page, Clara also says that it is no doctor. */
export const hasAdvice = (record: IngredientDetails) =>
  record.facts.some(({ kind }) => kind !== "WHAT" && kind !== "WHY");

/** Who should be careful, what it can do, and how much a day. */
export function Warnings({ record }: { record: IngredientDetails }) {
  const t = useTranslations("details");
  const format = useFormatter();
  const avoid = factsOf(record, "AVOID");
  const caution = factsOf(record, "CAUTION");
  const effects = factsOf(record, "EFFECT");
  const limits = factsOf(record, "LIMIT");

  const missing = (
    [
      ["AVOID", avoid.length + caution.length],
      ["EFFECT", effects.length],
      ["LIMIT", limits.length],
    ] satisfies [FactKind, number][]
  ).flatMap(([kind, count]) => (count === 0 ? [t(`missing.${kind}`)] : []));

  return (
    <>
      {avoid.length > 0 ? (
        <Fact title={t("avoid")} className={styles.caution}>
          <ul className={looks.people}>
            {sameAdvice(avoid).map((facts) => (
              <li key={`${facts[0]!.who} ${facts[0]!.text}`}>
                {facts.map(({ who }) => (who ? <strong key={who}>{capital(who)}</strong> : null))}
                <p>{facts[0]!.text}</p>
                <Proof facts={facts} />
              </li>
            ))}
          </ul>
        </Fact>
      ) : null}
      {caution.map((fact) => (
        <Fact key={fact.text} title={t("caution")} className={styles.caution}>
          <Said fact={fact} />
        </Fact>
      ))}
      {effects.length > 0 ? (
        <Fact title={t("effects")}>
          {effects.map((fact) => (
            <Said key={fact.text} fact={fact} />
          ))}
        </Fact>
      ) : null}
      {limits.length > 0 ? (
        <Fact title={t("limit")}>
          {limits.map((fact) => (
            <Limit key={fact.text} fact={fact} />
          ))}
          <small>{t("amountUnknown")}</small>
        </Fact>
      ) : null}
      {record.lookedIn && missing.length > 0 ? (
        <Fact title={t("missing.title")}>
          {t("missing.body", { parts: format.list(missing, { type: "disjunction" }) })}
        </Fact>
      ) : null}
    </>
  );
}
