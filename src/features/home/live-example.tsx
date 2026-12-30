"use client";

import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import type { LabelResult, ResultItem } from "@/features/ingredients/result";
import { CheckedStatus, SourceLink } from "../scan/result/details-sheet";
import { ItemTags } from "../scan/result/item-tags";
import { LabelPanel } from "../scan/result/label-panel";
import { createResultContext, ResultContext } from "../scan/result/result-context";

/** Something with several facts shows best what Clara does. */
function firstToShow({
  result,
  itemAt,
  recordOf,
}: ReturnType<typeof createResultContext>) {
  const items = result.ingredients.map(itemAt);
  return (
    items.find(
      (item) => item.allergens.length > 0 && recordOf(item)?.kind === "ADDITIVE",
    ) ??
    items.find((item) => recordOf(item)) ??
    items[0] ??
    null
  );
}

/** A label that already works on the home page: tap a word and read about it. */
export function LiveExample({ result }: { result: LabelResult }) {
  const t = useTranslations("home.example");
  const details = useTranslations("details");
  const [selected, setSelected] = useState<ResultItem | null>(() =>
    firstToShow(createResultContext(result, null, () => {})),
  );
  const context = useMemo(
    () => createResultContext(result, selected, setSelected),
    [result, selected],
  );
  const record = selected && context.recordOf(selected);

  return (
    <ResultContext value={context}>
      <section aria-labelledby="example-title">
        <h2 id="example-title" className="mb-3 text-xl font-bold">
          {t("title")}
        </h2>
        <div className="relative z-10">
          <LabelPanel intro />
        </div>
        {selected ? (
          <div
            aria-live="polite"
            className="mx-3 -mt-4 min-h-88 rounded-b-panel border border-line bg-paper p-5 pt-9 shadow-panel sm:mx-5 lg:min-h-80"
          >
            <p className="text-xl font-bold">{context.nameOf(selected)}</p>
            <div className="mt-2">
              <ItemTags item={selected} />
            </div>
            {record ? (
              <>
                <p className="mt-3">{record.explanation}</p>
                {record.purpose ? (
                  <p className="mt-2">
                    <span className="font-semibold">{details("whyUsed")}:</span>{" "}
                    {record.purpose}
                  </p>
                ) : null}
                {record.caution ? (
                  <p className="mt-2 flex gap-2 text-notice-ink">
                    <TriangleAlert aria-hidden className="mt-1 size-4.5 shrink-0" />
                    {record.caution}
                  </p>
                ) : null}
                <ul className="mt-2">
                  {record.sources.map((source) => (
                    <li key={`${source.url} ${source.section}`}>
                      <SourceLink {...source} />
                    </li>
                  ))}
                </ul>
                <p className="mt-2 text-base text-ink-soft">
                  <CheckedStatus record={record} />
                </p>
              </>
            ) : (
              <p className="mt-3">{details("unknownBody")}</p>
            )}
          </div>
        ) : null}
        <p className="mt-4 text-base text-ink-soft">{t("note")}</p>
      </section>
    </ResultContext>
  );
}
