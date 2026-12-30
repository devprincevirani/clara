"use client";

import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { site } from "@/config/site";
import type { LabelResult, ResultItem } from "@/features/ingredients/result";
import { useRouter } from "@/i18n/navigation";
import { PhotoViewer } from "../check/photo-viewer";
import { saveLabelText, usePhotoUrl } from "../label-store";
import { replaceName } from "../replace-name";
import { AllergenNotice } from "./allergen-notice";
import { DetailsSheet } from "./details-sheet";
import { IngredientList } from "./ingredient-list";
import { LabelPanel } from "./label-panel";
import { createResultContext, ResultContext } from "./result-context";
import { Summary } from "./summary";

type ResultSectionsProps = { text: string; result: LabelResult };

export function ResultSections({ text, result }: ResultSectionsProps) {
  const t = useTranslations("result.label");
  const router = useRouter();
  const photoUrl = usePhotoUrl();
  const [selected, setSelected] = useState<ResultItem | null>(null);
  const context = useMemo(
    () => createResultContext(result, selected, setSelected),
    [result, selected],
  );

  function correct(item: ResultItem, name: string) {
    const corrected = replaceName(text, item.name, name);
    if (corrected === text) router.push(site.links.check);
    else saveLabelText(corrected);
  }

  return (
    <ResultContext value={context}>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-14">
        <div className="space-y-10 lg:col-start-2">
          <AllergenNotice />
          <Summary />
        </div>
        <section className="lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:self-start">
          {photoUrl ? (
            <div className="mb-6 hidden lg:block">
              <PhotoViewer url={photoUrl} />
            </div>
          ) : null}
          <h2 className="text-2xl font-bold">{t("title")}</h2>
          <p className="mt-1 mb-4 text-ink-soft">{t("hint")}</p>
          <LabelPanel />
        </section>
        <div className="lg:col-start-2">
          <IngredientList onCorrect={correct} />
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
