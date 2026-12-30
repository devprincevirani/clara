import { CircleCheck, TriangleAlert } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import { removeModel, startUsing, stopUsing, testAgain } from "../actions";
import type { AiProblem } from "../problem";
import type { ModelView } from "../repository";

/** What the last test showed, in words. */
function TestReport({ model }: { model: ModelView }) {
  const t = useTranslations("staff.platform.models");
  const problems = useTranslations("staff.problems");
  const format = useFormatter();
  const { testedAt, testPassed, testMs, inputTokens, outputTokens } = model;

  if (!testedAt) return <p className="text-ink-soft">{t("notTested")}</p>;

  const date = format.dateTime(testedAt, { dateStyle: "long", timeStyle: "short" });
  const tokens =
    inputTokens !== null && outputTokens !== null
      ? t("tokens", { input: inputTokens, output: outputTokens })
      : null;

  if (testPassed) {
    const seconds = Math.max(0.1, Math.round((testMs ?? 0) / 100) / 10);
    return (
      <p className="flex gap-2.5">
        <CircleCheck aria-hidden className="mt-1 size-5 shrink-0 text-action" />
        <span>
          {t("passed", { date, seconds })} {tokens}
        </span>
      </p>
    );
  }
  const problem = (model.testProblem ?? "unreachable") as AiProblem;
  const detail = model.testDetail;
  return (
    <div className="flex gap-2.5 text-notice-ink">
      <TriangleAlert aria-hidden className="mt-1 size-5 shrink-0" />
      <div className="min-w-0">
        <p className="font-semibold">
          {t("failed", { date })} {problems(problem)}
        </p>
        {detail ? (
          <p className="mt-1 text-base">
            {t(problem === "misread" ? "missed" : "detail", { detail })}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export function ModelCard({ model }: { model: ModelView }) {
  const t = useTranslations("staff.platform.models");
  const cancel = useTranslations("staff")("cancel");
  const inUse = useTranslations("staff.ai.inUse");
  const isUsed = model.routes.length > 0;

  return (
    <li className="py-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="min-w-0 text-xl font-bold">{model.modelId}</h3>
        {isUsed ? (
          <span className="rounded-control bg-surface px-2.5 py-0.5 text-base font-semibold text-action">
            {t("inUse")}
          </span>
        ) : null}
      </div>
      <div className="mt-2 max-w-prose">
        <TestReport model={model} />
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {isUsed ? (
          <form action={stopUsing.bind(null, model.id)}>
            <SubmitButton variant="secondary">{inUse("stop")}</SubmitButton>
          </form>
        ) : model.testPassed ? (
          <form action={startUsing.bind(null, model.id)}>
            <SubmitButton>{t("use")}</SubmitButton>
          </form>
        ) : null}
        <form action={testAgain.bind(null, model.id)}>
          <SubmitButton
            variant="secondary"
            pending={t("pending", { seconds: limits.aiSeconds })}
          >
            {t("test")}
          </SubmitButton>
        </form>
        <ConfirmButton
          label={t("remove")}
          title={t("removeTitle", { name: model.modelId })}
          body={t("removeBody")}
          cancel={cancel}
          action={removeModel.bind(null, model.id)}
        />
      </div>
    </li>
  );
}
