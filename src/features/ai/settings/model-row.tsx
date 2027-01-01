import { useFormatter, useTranslations } from "next-intl";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { Tag } from "@/components/ui/tag";
import { limits } from "@/config/limits";
import { removeModel, startUsing, stopUsing, testAgain } from "../actions";
import type { AiProblem } from "../problem";
import type { ModelView } from "../repository";
import { TimeBar, TokenBar } from "./bars";
import styles from "./platform.module.css";
import { toSeconds, type Scale } from "./scale";
import { TestButton } from "./testing";

/** The numbers of the last test. Null when the platform gave no answer. */
export function measured({ testMs, inputTokens, outputTokens }: ModelView) {
  return testMs !== null && inputTokens !== null && outputTokens !== null
    ? { seconds: toSeconds(testMs), input: inputTokens, output: outputTokens }
    : null;
}

/** What the last test showed, in words. */
function TestReport({ model }: { model: ModelView }) {
  const t = useTranslations("staff.platform.models");
  const problems = useTranslations("staff.problems");
  const format = useFormatter();
  const { testedAt, testPassed, testDetail: detail } = model;
  const b = (word: React.ReactNode) => <strong>{word}</strong>;

  if (!testedAt) return <p>{t("notTested")}</p>;

  const date = format.dateTime(testedAt, { dateStyle: "long", timeStyle: "short" });
  if (testPassed) {
    return <p>{t.rich(model.testedTrick ? "passed" : "passedFirst", { date, b })}</p>;
  }

  const problem = (model.testProblem ?? "unreachable") as AiProblem;
  const isMissing = problem === "misread" || problem === "tricked";
  return (
    <>
      <p>
        {t.rich("failed", { date, b })} {problems(problem)}
      </p>
      {detail && isMissing ? (
        <p className="mt-2 flex flex-wrap items-center gap-2">
          <strong>{t("missed")}</strong>{" "}
          {detail.split(", ").map((name) => (
            <Tag key={name}>{name}</Tag>
          ))}
        </p>
      ) : null}
      {detail && !isMissing ? (
        <p className="mt-2 text-base text-ink-soft wrap-anywhere">
          {t("detail", { detail })}
        </p>
      ) : null}
    </>
  );
}

type ModelRowProps = {
  model: ModelView;
  /** The same for every model, so the bars can be compared. */
  scales: { time: Scale; tokens: Scale };
};

export function ModelRow({ model, scales }: ModelRowProps) {
  const t = useTranslations("staff.platform.models");
  const inUse = useTranslations("staff.ai.inUse");
  const cancel = useTranslations("staff")("cancel");
  const isUsed = model.routes.length > 0;
  const numbers = measured(model);

  return (
    <li className={styles.model}>
      <div aria-hidden className={styles.working} />
      <div>
        <h3 className="text-[clamp(1.875rem,2.7vw,2.625rem)] leading-none wrap-anywhere">
          {model.modelId}
        </h3>
        <p className="mt-3">
          <Tag tone={isUsed ? "strong" : "info"}>{isUsed ? t("inUse") : t("notInUse")}</Tag>
        </p>
        <div className={styles.buttons}>
          <TestButton
            action={testAgain.bind(null, model.id)}
            label={model.testedAt ? t("testAgain") : t("test")}
            pending={t("pending", { seconds: limits.aiSeconds })}
          />
          {isUsed ? (
            <form action={stopUsing.bind(null, model.id)}>
              <SubmitButton variant="secondary">{inUse("stop")}</SubmitButton>
            </form>
          ) : model.testPassed ? (
            <form action={startUsing.bind(null, model.id)}>
              <SubmitButton variant="secondary">{t("use")}</SubmitButton>
            </form>
          ) : null}
          <ConfirmButton
            label={t("remove")}
            title={t("removeTitle", { name: model.modelId })}
            body={t("removeBody")}
            cancel={cancel}
            action={removeModel.bind(null, model.id)}
          />
        </div>
      </div>
      <div className={styles.result}>
        {numbers ? (
          <div className={styles.bars}>
            <TimeBar seconds={numbers.seconds} scale={scales.time} />
            <TokenBar {...numbers} scale={scales.tokens} />
          </div>
        ) : null}
        <div className={styles.report}>
          <TestReport model={model} />
        </div>
      </div>
    </li>
  );
}
