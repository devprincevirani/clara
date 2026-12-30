import { useFormatter, useTranslations } from "next-intl";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "./result-context";

/** What we can say about an ingredient in one or two sentences. */
export function useExplanation() {
  const t = useTranslations("result.ingredients");
  const details = useTranslations("details");
  const className = useTranslations("additiveClasses");
  const format = useFormatter();
  const { result, recordOf } = useResult();

  /** "short": without the sentence that would be the same for every unknown one. */
  return (item: ResultItem, short = false) => {
    switch (item.status) {
      case "matched":
        return recordOf(item)?.explanation;
      case "suggestion":
        return t("didYouMean", {
          names: format.list(
            item.ingredientIds.map((id) => result.details[id]!.displayName),
            { type: "disjunction" },
          ),
        });
      case "conflict":
        return `${details("conflictTitle")}.`;
      case "group":
        return details("classOnlyBody");
      case "unknown":
        return [
          item.labelClass && t("listedAs", { name: className(item.labelClass) }),
          short ? null : t("noRecord"),
        ]
          .filter(Boolean)
          .join(" ");
    }
  };
}
