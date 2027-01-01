"use client";

import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { TestAnswer } from "@/features/ai/change-prompt";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import type { PhotoReading, PhotoTry } from "@/features/ai/try-prompt";
import { PhotoButton } from "@/features/scan/photo/photo-button";
import { compareWords } from "@/lib/compare";
import { SampleLabel } from "../sample-label";
import styles from "./prompt.module.css";
import { ReadingPaper } from "./reading";

/** Our own label, and then what the AI has copied from it. */
export function LabelsStage({ answer }: { answer: TestAnswer | null }) {
  const t = useTranslations("staff.prompt.result");
  const problem = useTranslations("staff.problems");
  if (!answer || answer.status === "changed") return <SampleLabel />;

  if (answer.status === "passed") {
    return (
      <>
        {answer.readings.map(({ read }, place) => (
          <ReadingPaper key={place} read={read} title={t("read")} />
        ))}
        <p>{t("trick")}</p>
      </>
    );
  }
  const wrong = answer.readings.filter(({ printed, read }) =>
    compareWords(printed, read).some(({ kind }) => kind !== "same"),
  );
  return (
    <>
      <p data-answer className={styles.problem}>
        <b>{answer.model}</b>
        {problem(answer.problem)}
      </p>
      {wrong.map((reading, place) => (
        <ReadingPaper key={place} {...reading} title={t("read")} />
      ))}
      {wrong.length > 0 ? null : <SampleLabel />}
    </>
  );
}

/** Capitals are no difference for a shopper. The marks do not show them either. */
const isSame = (one: PhotoReading, other: PhotoReading) =>
  one.status === other.status &&
  compareWords(one.text, other.text).every(({ kind }) => kind === "same");

type PhotoStageProps = {
  url: string | null;
  answer: PhotoTry | null;
  /** The text was changed, so there are two answers to compare. */
  isChanged: boolean;
  readers: PhotoCompany[];
  ready: boolean;
  onChoose: (file: File) => void;
  onAgain: () => void;
};

/** A photo of the admin, and what the AI copies from it, now and with the change. */
export function PhotoStage(props: PhotoStageProps) {
  const { url, answer, isChanged, readers, ready, onChoose, onAgain } = props;
  const t = useTranslations("staff.prompt.photo");
  const problem = useTranslations("staff.problems");
  const format = useFormatter();
  // Without a model there is nobody to read the photo. The bar says so.
  const canRead = readers.length > 0;
  const names = (companies: PhotoCompany[]) =>
    format.list(companies.map(({ name }) => name), { type: "disjunction" });
  const learning = readers.filter(({ learns }) => learns);

  const where = canRead ? (
    <p>
      {t("where", { names: names(readers) })}{" "}
      {learning.length > 0 ? t("learns", { names: names(learning) }) : null}
    </p>
  ) : null;
  if (!url) {
    return (
      <div className={styles.noPhoto}>
        <p>{t("hint")}</p>
        {canRead ? (
          <PhotoButton size="large" variant="secondary" onPhoto={onChoose}>
            {t("choose")}
          </PhotoButton>
        ) : null}
        {where}
      </div>
    );
  }

  const paper = (title: string, { status, text }: PhotoReading, other?: PhotoReading) =>
    status === "read" ? (
      <ReadingPaper title={title} printed={other?.text || undefined} read={text} mark="added" />
    ) : (
      <div data-answer className={styles.paper}>
        <h3>{title}</h3>
        <p>{t(status)}</p>
      </div>
    );

  return (
    <>
      <div className={styles.pack} data-small={answer?.status === "read"}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a photo from this device */}
        <img src={url} alt={t("alt")} />
        <i aria-hidden />
      </div>
      {answer?.status === "failed" ? (
        <p data-answer className={styles.problem}>
          {problem(answer.problem)}
        </p>
      ) : null}
      {answer?.status === "read" && isChanged ? (
        <>
          <p data-answer>
            <b>
              {isSame(answer.now, answer.changed) ? t("same") : t("different")}
            </b>
          </p>
          <div className={styles.both}>
            {paper(t("before"), answer.now, answer.changed)}
            {paper(t("after"), answer.changed, answer.now)}
          </div>
        </>
      ) : null}
      {answer?.status === "read" && !isChanged ? paper(t("before"), answer.now) : null}
      {canRead && ready ? (
        <>
          {answer ? null : <p>{t("changed")}</p>}
          <div className={styles.photoButtons}>
            {answer?.status === "read" ? null : (
              <Button variant="secondary" onClick={onAgain}>
                {t("again")}
              </Button>
            )}
            <PhotoButton variant="secondary" onPhoto={onChoose}>
              {t("another")}
            </PhotoButton>
          </div>
        </>
      ) : null}
    </>
  );
}
