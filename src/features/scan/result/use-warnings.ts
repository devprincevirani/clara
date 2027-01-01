import { useTranslations } from "next-intl";
import { factsOf } from "@/features/ingredients/facts";
import type { IngredientDetails } from "@/features/ingredients/result";

/** The warnings of a record, each in one or two sentences. */
export function useWarnings() {
  const t = useTranslations("details");

  return (record: Pick<IngredientDetails, "facts"> | undefined) => {
    if (!record) return [];
    const who = factsOf(record, "AVOID").map((fact) => fact.who ?? fact.text);
    return [
      ...(who.length > 0 ? [t("avoidShort", { who: who.join("; ") })] : []),
      ...factsOf(record, "CAUTION").map(({ text }) => text),
      ...factsOf(record, "EFFECT").map(({ text }) => text),
    ];
  };
}
