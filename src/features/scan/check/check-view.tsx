"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Container } from "@/components/layout/container";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { Link, useRouter } from "@/i18n/navigation";
import { useScan } from "../photo/scan-provider";
import { PhotoButton } from "../photo/photo-button";
import {
  saveCheckedList,
  useLabelText,
  usePhotoNotes,
  usePhotoUrl,
  type PhotoNotes,
} from "../label-store";
import { fromRows, isUnclear, toRows } from "./label-rows";
import { PhotoViewer } from "./photo-viewer";
import { newRow, RowList } from "./row-list";

type CheckFormProps = {
  text: string;
  /** Null when the list was typed. */
  notes: PhotoNotes | null;
  photoUrl: string | null;
};

function CheckForm({ text, notes, photoUrl }: CheckFormProps) {
  const t = useTranslations("check");
  const scan = useTranslations("scan");
  const router = useRouter();
  const { read } = useScan();
  const [first] = useState(() => {
    const rows = toRows(text);
    const make = (row: string) => newRow(row, isUnclear(row, notes?.unclear ?? []));
    return {
      ingredients: rows.ingredients.map(make),
      statements: rows.statements.map(make),
    };
  });
  const [ingredients, setIngredients] = useState(first.ingredients);
  const [statements, setStatements] = useState(first.statements);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    const list = fromRows({
      ingredients: ingredients.map((row) => row.text),
      statements: statements.map((row) => row.text),
    });
    if (toRows(list).ingredients.length === 0) return setError(scan("empty"));
    if (list.length > limits.labelText) {
      return setError(scan("tooLong", { max: limits.labelText }));
    }
    saveCheckedList(list, notes);
    router.push(site.links.result);
  }

  return (
    <Container className="py-8 sm:py-12">
      <h1 className="text-title font-bold">{t(notes ? "title" : "typedTitle")}</h1>
      <p className="mt-4 max-w-prose text-xl text-ink-soft">{t("intro")}</p>
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-14">
        {photoUrl ? (
          <div className="lg:sticky lg:top-8 lg:self-start">
            <PhotoViewer url={photoUrl} />
          </div>
        ) : null}
        <form onSubmit={submit} noValidate className="max-w-2xl space-y-10">
          {notes?.cutOff ? (
            <p className="rounded-control border border-notice-line bg-notice p-4 font-semibold text-notice-ink">
              {t("cutOff")}
            </p>
          ) : null}
          <RowList
            title={t("ingredients")}
            rows={ingredients}
            onChange={setIngredients}
            label={(number) => t("ingredient", { number })}
            add={t("addIngredient")}
          />
          <RowList
            title={t("statements")}
            empty={t("noStatement")}
            rows={statements}
            onChange={setStatements}
            label={(number) => t("statement", { number })}
            add={t("addStatement")}
            placeholder={t("statementExample")}
          />
          <div>
            {error ? (
              <p role="alert" className="mb-3 font-semibold text-notice-ink">
                {error}
              </p>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button type="submit" size="large">
                {t("submit")}
              </Button>
              {notes ? (
                <PhotoButton camera variant="secondary" size="large" onPhoto={read}>
                  {t("again")}
                </PhotoButton>
              ) : null}
            </div>
            <p className="mt-4 text-base text-ink-soft">{scan("privacy")}</p>
          </div>
        </form>
      </div>
    </Container>
  );
}

/** The step between the photo and the result: is the text right? */
export function CheckView() {
  const t = useTranslations("check.none");
  const text = useLabelText();
  const notes = usePhotoNotes();
  const photoUrl = usePhotoUrl();

  // The browser has not told us yet.
  if (text === undefined || notes === undefined) return null;
  if (!text) {
    return (
      <PageIntro title={t("title")} body={t("body")}>
        <Button asChild>
          <Link href={site.links.home}>{t("action")}</Link>
        </Button>
      </PageIntro>
    );
  }
  // The key fills the rows again when a new photo has been read.
  return <CheckForm key={text} text={text} notes={notes} photoUrl={photoUrl ?? null} />;
}
