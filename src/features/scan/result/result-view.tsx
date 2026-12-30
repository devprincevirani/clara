"use client";

import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { PhotoViewer } from "../check/photo-viewer";
import { useLabelText, usePhotoNotes, usePhotoUrl } from "../label-store";
import { useScan } from "../photo/scan-provider";
import { ResultSections } from "./result-sections";
import { ScanAgain } from "./scan-again";
import { useLabelResult } from "./use-label-result";

function Loading() {
  const t = useTranslations("result");
  return (
    <Container className="min-h-dvh animate-late py-20">
      <p role="status" className="text-xl text-ink-soft">
        {t("loading")}
      </p>
    </Container>
  );
}

/** The title, the photo it came from, and the way to correct the list. */
function ResultHeader() {
  const t = useTranslations("result");
  const notes = usePhotoNotes();
  const photoUrl = usePhotoUrl();

  return (
    <div className="mb-8 space-y-5">
      <h1 className="text-title font-bold">{t("title")}</h1>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-panel bg-tint p-4 sm:p-5">
        {photoUrl ? (
          <div className="lg:hidden">
            <PhotoViewer url={photoUrl} small />
          </div>
        ) : null}
        <p className="min-w-48 flex-1 font-semibold">
          {t(notes && !notes.checked ? "fromPhoto" : "compare")}
        </p>
        <Button asChild variant="secondary" className="w-full sm:w-auto">
          <Link href={site.links.check}>
            <Pencil aria-hidden className="size-4.5" />
            {t("fix")}
          </Link>
        </Button>
      </div>
    </div>
  );
}

function LoadedResult({ text, readers }: { text: string; readers: string[] }) {
  const t = useTranslations("result");
  const { state, retry } = useLabelResult(text);
  const { setTyping } = useScan();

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
          <Link href={site.links.home} onClick={() => setTyping(true)}>
            {t("change")}
          </Link>
        </Button>
      </PageIntro>
    );
  }
  return (
    <>
      <Container className="py-8 sm:py-12">
        <ResultHeader />
        <ResultSections text={text} result={state.result} />
      </Container>
      {readers.length > 0 ? <ScanAgain readers={readers} /> : null}
    </>
  );
}

/** "readers" are the companies that may get the next photo. */
export function ResultView({ readers }: { readers: string[] }) {
  const t = useTranslations("result.none");
  const text = useLabelText();

  if (text === undefined) return <Loading />;
  if (!text) {
    return (
      <PageIntro title={t("title")} body={t("body")}>
        <Button asChild>
          <Link href={site.links.home}>{t("action")}</Link>
        </Button>
      </PageIntro>
    );
  }
  // The key starts a fresh request when the text is corrected.
  return <LoadedResult key={text} text={text} readers={readers} />;
}
