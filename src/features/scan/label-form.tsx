"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { limits } from "@/config/limits";
import { site } from "@/config/site";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { startWithText, useLabelText } from "./label-store";

/**
 * The text box, on a white label. With "focus" the cursor starts in it, so
 * typing needs no extra tap.
 */
export function LabelForm({ focus = false }: { focus?: boolean }) {
  const t = useTranslations("scan");
  const router = useRouter();
  const saved = useLabelText();
  const form = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // On a phone the whole form then fits above the keyboard. The header goes
    // away while the page moves, so it needs no room.
    if (focus && form.current && window.matchMedia("(max-width: 63.99rem)").matches) {
      window.scrollBy(0, form.current.getBoundingClientRect().top - 4);
    }
  }, [focus]);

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
    <form
      ref={form}
      onSubmit={submit}
      noValidate
      className="day rounded-panel p-4 shadow-panel sm:p-7"
    >
      <Field name="label" label={t("field")} hint={t("hint")} error={error}>
        {({ className, ...props }) => (
          <textarea
            {...props}
            rows={5}
            autoFocus={focus}
            autoComplete="off"
            // The browser ignores a later default once somebody has typed.
            defaultValue={saved ?? ""}
            className={cn(className, "text-xl leading-normal")}
          />
        )}
      </Field>
      <Button
        type="submit"
        size="large"
        // Until our code runs, sending would put the list in the address.
        disabled={saved === undefined}
        className="mt-4 w-full max-sm:px-2 max-sm:text-lg"
      >
        {t("submit")}
      </Button>
      <p className="mt-3 text-base text-ink-soft">{t("privacy")}</p>
    </form>
  );
}
