"use client";

import { useTranslations } from "next-intl";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { saveLabelText, useLabelText } from "./label-text";

export function LabelForm() {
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
    saveLabelText(text);
    router.push(site.links.result);
  }

  return (
    <form onSubmit={submit} noValidate className="max-w-2xl">
      <label htmlFor="label" className="text-lg font-semibold">
        {t("field")}
      </label>
      <textarea
        id="label"
        name="label"
        rows={7}
        // The browser ignores a later default once somebody has typed.
        defaultValue={saved ?? ""}
        aria-invalid={error !== null}
        aria-describedby={error ? "label-error label-privacy" : "label-privacy"}
        className="mt-2 block w-full rounded-control border border-control bg-paper p-4 aria-invalid:border-notice-line aria-invalid:border-2"
      />
      {error ? (
        <p id="label-error" role="alert" className="mt-2 font-semibold text-notice-ink">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        size="large"
        // Until our code runs, sending would put the list in the address.
        disabled={saved === undefined}
        className="mt-5 w-full sm:w-auto"
      >
        {t("submit")}
      </Button>
      <p id="label-privacy" className="mt-4 text-base text-ink-soft">
        {t("privacy")}
      </p>
    </form>
  );
}
