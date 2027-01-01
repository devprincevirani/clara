import { useFormatter, useTranslations } from "next-intl";
import { factText } from "@/features/ingredients/facts";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "./result-context";

/** What we can say about an ingredient in one or two sentences. */
export function useExplanation() {
  const t = useTranslations("result.ingredients");
  const details = useTranslations("details");
  const looking = useTranslations("result.looking");
  const className = useTranslations("additiveClasses");
  const format = useFormatter();
  const { result, recordOf } = useResult();

  /** "short": without the sentence that would be the same for every unknown one. */
  return (item: ResultItem, short = false) => {
    switch (item.status) {
      case "matched": {
        const record = recordOf(item);
        return record && factText(record, "WHAT");
      }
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
      case "looking":
        return looking("sentence");
      case "unknown":
        return [
          item.labelClass && t("listedAs", { name: className(item.labelClass) }),
          short ? null : t(item.searched ? "nothingFound" : "noRecord"),
        ]
          .filter(Boolean)
          .join(" ");
    }
  };
}
