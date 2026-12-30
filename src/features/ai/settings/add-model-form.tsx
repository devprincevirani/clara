"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import { addModel } from "../actions";
import type { AiProblem } from "../problem";
import { TestingMark } from "./testing";

type Available = { models: string[] } | { problem: AiProblem };

/** The models that the saved key can use, or undefined while we ask. */
function useAvailableModels(platformId: string) {
  const [available, setAvailable] = useState<Available>();

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/ai/platforms/${platformId}/models`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Status ${response.status}`);
        setAvailable((await response.json()) as Available);
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailable({ problem: "unreachable" });
      });
    return () => controller.abort();
  }, [platformId]);

  return available;
}

type AddModelFormProps = {
  platformId: string;
  suggested?: string;
  /** Puts the suggested name in the field, so one click is enough. */
  fill?: boolean;
};

export function AddModelForm({ platformId, suggested, fill }: AddModelFormProps) {
  const t = useTranslations("staff.platform.add");
  const problems = useTranslations("staff.problems");
  const [state, action] = useActionState(addModel.bind(null, platformId), null);
  const available = useAvailableModels(platformId);

  const models = available && "models" in available ? available.models : [];
  const status = !available
    ? t("loading")
    : "models" in available
      ? t("found", { count: models.length })
      : `${problems(available.problem)} ${t("typeAnyway")}`;

  return (
    <form action={action} noValidate className="grid max-w-2xl gap-5">
      <TestingMark />
      <Field
        name="model"
        label={t("label")}
        error={state?.error}
        hint={
          <>
            <span role="status">{status}</span>
            {suggested ? ` ${t("suggested", { model: suggested })}` : null}
          </>
        }
      >
        {(props) => (
          <>
            <input
              {...props}
              list="available-models"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              defaultValue={state?.value ?? (fill ? suggested : undefined)}
            />
            <datalist id="available-models">
              {models.map((model) => (
                <option key={model} value={model} />
              ))}
            </datalist>
          </>
        )}
      </Field>
      <SubmitButton
        size="large"
        pending={t("pending", { seconds: limits.aiSeconds })}
        className="w-full sm:w-auto sm:justify-self-start"
      >
        {t("submit")}
      </SubmitButton>
    </form>
  );
}
