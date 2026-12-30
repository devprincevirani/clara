"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { allItems } from "@/features/ingredients/build-result";
import type { LabelResult, ResultItem } from "@/features/ingredients/result";
import { useRouter } from "@/i18n/navigation";
import { saveLabelText, startWithText, useEditLink } from "../label-store";
import { replaceName } from "../replace-name";
import { AllergenNotice } from "./allergen-notice";
import { DetailsSheet } from "./details-sheet";
import { ItemSection } from "./item-section";
import { LabelPanel } from "./label-panel";
import { ResultContext } from "./result-context";
import { Summary } from "./summary";

type ResultSectionsProps = { text: string; result: LabelResult };

export function ResultSections({ text, result }: ResultSectionsProps) {
  const t = useTranslations("result");
  const details = useTranslations("details");
  const className = useTranslations("additiveClasses");
  const format = useFormatter();
  const router = useRouter();
  const editLink = useEditLink();
  const [selected, setSelected] = useState<ResultItem | null>(null);

  const context = useMemo(() => {
    const byKey = new Map(allItems(result.items).map((item) => [item.key, item]));
    const recordOf = (item: ResultItem) =>
      item.status === "matched"
        ? result.details[item.ingredientIds[0]!]
        : undefined;
    return {
      result,
      itemAt: (key: string) => byKey.get(key)!,
      recordOf,
      nameOf: (item: ResultItem) => recordOf(item)?.displayName ?? item.name,
      open: setSelected,
    };
  }, [result]);

  function correct(item: ResultItem, name: string) {
    const corrected = replaceName(text, item.name, name);
    if (corrected === text) router.push(editLink);
    else saveLabelText(corrected);
  }

  function startAgain() {
    startWithText(null);
    router.push(site.links.scan);
  }

  const positionOf = (item: ResultItem) => Number(item.key.split(".")[0]) + 1;
  const jobOf = (item: ResultItem) => {
    const record = context.recordOf(item);
    const slug = item.labelClass ?? record?.functionalClasses[0];
    const number = record?.insNumber;
    return [
      slug ? className(slug) : null,
      number ? details("ins", { number }) : null,
    ]
      .filter(Boolean)
      .join(", ");
  };

  return (
    <ResultContext value={context}>
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-16">
        <div className="space-y-12">
          <AllergenNotice />
          <Summary />
          <ItemSection
            title={t("check.title")}
            intro={t("check.intro")}
            keys={result.toCheck}
            note={(item) =>
              item.status === "conflict"
                ? details("conflictTitle")
                : t("check.didYouMean", {
                    names: format.list(
                      item.ingredientIds.map(
                        (id) => result.details[id]!.displayName,
                      ),
                      { type: "disjunction" },
                    ),
                  })
            }
          />
          <ItemSection
            title={t("sugar.title")}
            intro={t("sugar.intro")}
            keys={result.addedSugars}
            note={(item) =>
              t("sugar.position", {
                position: positionOf(item),
                total: result.items.length,
              })
            }
          />
          <ItemSection
            title={t("additives.title")}
            intro={t("additives.intro")}
            keys={result.additives}
            note={jobOf}
          />
          <ItemSection
            title={t("cautions.title")}
            keys={result.cautions}
            note={(item) => context.recordOf(item)?.caution}
          />
        </div>
        <div className="lg:sticky lg:top-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          <LabelPanel />
        </div>
        <div className="space-y-12">
          <ItemSection
            title={t("unknown.title")}
            intro={t("unknown.intro")}
            keys={result.unknown}
            note={(item) =>
              item.status === "group"
                ? t("unknown.classOnly")
                : item.labelClass
                  ? t("unknown.listedAs", { name: className(item.labelClass) })
                  : null
            }
          />
          <Button variant="secondary" onClick={startAgain}>
            {t("another")}
          </Button>
        </div>
      </div>
      <DetailsSheet
        item={selected}
        onClose={() => setSelected(null)}
        onCorrect={correct}
      />
    </ResultContext>
  );
}
