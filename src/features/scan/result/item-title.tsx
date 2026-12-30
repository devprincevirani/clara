import { useFormatter, useTranslations } from "next-intl";
import type { ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { useResult } from "./result-context";

/** The name opens the details. Its button covers the whole tile (see .open). */
export function ItemTitle({ item, className }: { item: ResultItem; className: string }) {
  const { nameOf, open } = useResult();
  return (
    <h3>
      <button
        type="button"
        aria-haspopup="dialog"
        className={className}
        onClick={() => open(item)}
      >
        {splitName(nameOf(item)).name}
      </button>
    </h3>
  );
}

/** The amount, only when the label itself gives it. */
export function usePercent() {
  const t = useTranslations("result.ingredients");
  const format = useFormatter();
  return (item: ResultItem) => {
    if (item.percent === null) return null;
    const share = format.number(item.percent / 100, {
      style: "percent",
      maximumFractionDigits: 2,
    });
    return { share, onLabel: t("percent", { share }) };
  };
}
