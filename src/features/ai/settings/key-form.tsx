"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import { changeKey } from "../actions";

/** Closed until the admin wants to change the key. */
export function KeyForm({ platformId }: { platformId: string }) {
  const t = useTranslations("staff.platform.key");
  const [state, action] = useActionState(changeKey.bind(null, platformId), null);
  const saved = state && "saved" in state ? state.saved : null;
  const error = state && "error" in state ? state.error : null;

  return (
    <>
      <p role="status" className={saved ? "mt-3 font-semibold" : undefined}>
        {saved}
      </p>
      {/* A new key closes the form again. */}
      <details key={saved ? "saved" : "open"} className="mt-3">
        <summary className="inline-flex min-h-touch cursor-pointer items-center font-semibold text-action underline underline-offset-4">
          {t("change")}
        </summary>
        <form action={action} noValidate className="mt-3 max-w-xl space-y-5">
          <Field name="key" label={t("label")} hint={t("hint")} error={error}>
            {(props) => (
              <input {...props} type="password" autoComplete="off" spellCheck={false} />
            )}
          </Field>
          <SubmitButton pending={t("pending", { seconds: limits.aiSeconds })}>
            {t("submit")}
          </SubmitButton>
        </form>
      </details>
    </>
  );
}
