"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { startWithText, useLabelText } from "./label-store";

/** With "focus" the cursor starts in the field, so typing needs no extra tap. */
export function LabelForm({ focus = false }: { focus?: boolean }) {
  const t = useTranslations("scan");
  const router = useRouter();
  const saved = useLabelText();
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const field = event.currentTarget.elements.namedItem("label");
    if (!(field instanceof HTMLTextAreaElement)) return;

    const text = field.value.trim();
    if (!text || text.length > limits.labelText) {
      setError(text ? t("tooLong", { max: limits.labelText }) : t("empty"));
      field.focus();
      return;
    }
    startWithText(text);
    router.push(site.links.result);
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-xl">
      <Field name="label" label={t("field")} hint={t("hint")} error={error}>
        {(props) => (
          <textarea
            {...props}
            rows={6}
            autoFocus={focus}
            // The browser ignores a later default once somebody has typed.
            defaultValue={saved ?? ""}
          />
        )}
      </Field>
      <Button
        type="submit"
        size="large"
        // Until our code runs, sending would put the list in the address.
        disabled={saved === undefined}
        className="mt-5 w-full sm:w-auto"
      >
        {t("submit")}
      </Button>
      <p className="mt-4 text-base text-ink-soft">{t("privacy")}</p>
    </form>
  );
}
