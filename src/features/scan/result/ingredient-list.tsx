import { ChevronRight, TriangleAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ResultItem } from "@/features/ingredients/result";
import { cn } from "@/lib/cn";
import { ItemTags } from "./item-tags";
import { useResult } from "./result-context";

type RowProps = {
  item: ResultItem;
  onCorrect: (item: ResultItem, name: string) => void;
};

function Row({ item, onCorrect }: RowProps) {
  const t = useTranslations("result.ingredients");
  const details = useTranslations("details");
  const className = useTranslations("additiveClasses");
  const format = useFormatter();
  const { result, nameOf, recordOf, open, selected } = useResult();
  const record = recordOf(item);
  const candidates = item.ingredientIds.map((id) => result.details[id]!.displayName);

  const explanation = {
    matched: record?.explanation,
    suggestion: t("didYouMean", {
      names: format.list(candidates, { type: "disjunction" }),
    }),
    conflict: `${details("conflictTitle")}.`,
    group: details("classOnlyBody"),
    unknown: item.labelClass
      ? t("listedAs", { name: className(item.labelClass) })
      : t("noRecord"),
  }[item.status];

  return (
    <li className="py-1">
      <button
        type="button"
        data-opens-details
        aria-haspopup="dialog"
        onClick={() => open(item)}
        className={cn(
          "group flex items-center gap-3 rounded-control -mx-3 w-[calc(100%+1.5rem)] px-3 py-3 text-left transition-colors hover:bg-surface",
          selected?.key === item.key && "bg-tint",
        )}
      >
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="min-w-0 text-lg font-bold leading-snug">{nameOf(item)}</span>
            <ItemTags item={item} />
          </span>
          <span className="block text-ink-soft">{explanation}</span>
          {record?.caution ? (
            <span className="flex gap-2 text-notice-ink">
              <TriangleAlert aria-hidden className="mt-1 size-4.5 shrink-0" />
              {record.caution}
            </span>
          ) : null}
        </span>
        <ChevronRight
          aria-hidden
          className="size-5 shrink-0 text-control transition-transform group-hover:translate-x-0.5"
        />
      </button>
      {item.status === "suggestion" ? (
        <span className="flex flex-wrap gap-2 pb-3">
          {candidates.map((name) => (
            <Button key={name} variant="secondary" onClick={() => onCorrect(item, name)}>
              {details("useSuggestion", { name })}
            </Button>
          ))}
        </span>
      ) : null}
    </li>
  );
}

/** Every ingredient once, with one line that needs no tap to read. */
export function IngredientList({ onCorrect }: Pick<RowProps, "onCorrect">) {
  const t = useTranslations("result.ingredients");
  const { result, itemAt, recordOf } = useResult();
  const notChecked = result.ingredients.filter(
    (key) => recordOf(itemAt(key))?.status === "UNVERIFIED",
  ).length;

  return (
    <section>
      <h2 className="text-2xl font-bold">{t("title")}</h2>
      <p className="mt-1 text-ink-soft">{t("intro")}</p>
      {notChecked > 0 ? (
        <p className="mt-3 rounded-control bg-surface p-3 text-base">
          {t("notChecked", { count: notChecked })}
        </p>
      ) : null}
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {result.ingredients.map((key) => (
          <Row key={key} item={itemAt(key)} onCorrect={onCorrect} />
        ))}
      </ul>
    </section>
  );
}
