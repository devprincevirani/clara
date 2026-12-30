"use client";

import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { exampleLabel } from "@/config/example-label";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { useEditLink, useLabelText } from "../label-store";
import { ResultSections } from "./result-sections";
import { useLabelResult } from "./use-label-result";

function Loading() {
  const t = useTranslations("result");
  return (
    <Container className="py-20">
      <p role="status" className="text-xl text-ink-soft">
        {t("loading")}
      </p>
    </Container>
  );
}

function LoadedResult({ text }: { text: string }) {
  const t = useTranslations("result");
  const { state, retry } = useLabelResult(text);
  const editLink = useEditLink();

  if (state.status === "loading") return <Loading />;
  if (state.status === "failed") {
    return (
      <PageIntro title={t("failed.title")} body={t("failed.body")}>
        <Button onClick={retry}>{t("failed.retry")}</Button>
      </PageIntro>
    );
  }
  if (state.result.items.length === 0) {
    return (
      <PageIntro title={t("noIngredients.title")} body={t("noIngredients.body")}>
        <Button asChild>
          <Link href={editLink}>{t("change")}</Link>
        </Button>
      </PageIntro>
    );
  }
  return (
    <Container className="py-8 sm:py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 className="text-title font-bold">{t("title")}</h1>
        <Button asChild variant="secondary">
          <Link href={editLink}>{t("change")}</Link>
        </Button>
        {text === exampleLabel ? (
          <p className="w-full text-ink-soft">{t("exampleNote")}</p>
        ) : null}
      </div>
      <ResultSections text={text} result={state.result} />
    </Container>
  );
}

export function ResultView() {
  const t = useTranslations("result.none");
  const text = useLabelText();

  if (text === undefined) return <Loading />;
  if (!text) {
    return (
      <PageIntro title={t("title")} body={t("body")}>
        <Button asChild>
          <Link href={site.links.scan}>{t("action")}</Link>
        </Button>
      </PageIntro>
    );
  }
  // The key starts a fresh request when the text is corrected.
  return <LoadedResult key={text} text={text} />;
}
