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

/** Who should be careful, and what it can do. */
export function Warnings({ record }: { record: IngredientDetails }) {
  const t = useTranslations("details");
  const avoid = factsOf(record, "AVOID");
  const effects = factsOf(record, "EFFECT");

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
      {factsOf(record, "CAUTION").map((fact) => (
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
    </>
  );
}

/** How much a day, and what the sources did not say. */
export function Limits({ record }: { record: IngredientDetails }) {
  const t = useTranslations("details");
  const format = useFormatter();
  const limits = factsOf(record, "LIMIT");
  const has = (...kinds: FactKind[]) => record.facts.some(({ kind }) => kinds.includes(kind));
  const missing = [
    ...(has("AVOID", "CAUTION") ? [] : [t("missing.AVOID")]),
    ...(has("EFFECT") ? [] : [t("missing.EFFECT")]),
    ...(has("LIMIT") ? [] : [t("missing.LIMIT")]),
  ];

  return (
    <>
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
