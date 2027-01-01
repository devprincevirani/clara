"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type ComponentProps } from "react";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import { Link } from "@/i18n/navigation";
import { useLabelText } from "../label-store";
import { useScan } from "../photo/scan-provider";
import { Result, type View } from "./result";
import { useLabelResult } from "./use-label-result";

/** Dark from the first moment, so that nothing flashes. */
function Loading() {
  const t = useTranslations("result");
  return (
    <div data-night-page className="min-h-dvh px-gutter pt-[18svh]">
      <p
        role="status"
        className="animate-late text-title font-extrabold tracking-tight [font-stretch:78%]"
      >
        {t("loading")}
      </p>
    </div>
  );
}

type LoadedResultProps = Omit<ComponentProps<typeof Result>, "result">;

function LoadedResult({ text, ...props }: LoadedResultProps) {
  const t = useTranslations("result");
  const { state, retry } = useLabelResult(text);
  const { setTyping } = useScan();

  if (state.status === "loading") return <Loading />;
  if (state.status === "failed") {
    return (
      <PageIntro title={t("failed.title")} body={t("failed.body")}>
        <Button size="large" onClick={retry}>
          {t("failed.retry")}
        </Button>
      </PageIntro>
    );
  }
  if (state.result.items.length === 0) {
    return (
      <PageIntro
        title={t("noIngredients.title")}
        body={t("noIngredients.body")}
        photo="flour"
      >
        <Button asChild size="large">
          <Link href={site.links.home} onClick={() => setTyping(true)}>
            {t("change")}
          </Link>
        </Button>
      </PageIntro>
    );
  }
  return <Result text={text} result={state.result} {...props} />;
}

/** "readers" are the companies that may get the next photo. */
export function ResultView({ readers }: { readers: PhotoCompany[] }) {
  const t = useTranslations("result.none");
  const text = useLabelText();
  // Here, so that a corrected list opens in the same view.
  const [view, setView] = useState<View>("photos");
  const correctedRef = useRef<string>(null);

  if (text === undefined) return <Loading />;
  if (!text) {
    return (
      <PageIntro title={t("title")} body={t("body")}>
        <Button asChild size="large">
          <Link href={site.links.home}>{t("action")}</Link>
        </Button>
      </PageIntro>
    );
  }
  // The key starts a fresh request when the text is corrected.
  return (
    <LoadedResult
      key={text}
      text={text}
      readers={readers}
      view={view}
      onView={setView}
      correctedRef={correctedRef}
    />
  );
}
