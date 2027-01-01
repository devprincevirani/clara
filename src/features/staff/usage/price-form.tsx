"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useActionState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import type { ModelUsage } from "@/features/ai/usage";
import { saveModelPrice } from "./actions";
import { priceText } from "./money";
import styles from "./usage.module.css";
import { useFirstMistake } from "./use-first-mistake";

type PriceFormProps = Pick<ModelUsage, "modelId" | "price" | "official"> & { id: string };

/** The price of one model. Ours is filled in, and the admin can change it. */
export function PriceForm({ id, modelId, price, official }: PriceFormProps) {
  const t = useTranslations("staff.usage.price");
  const format = useFormatter();
  const [state, action, isPending] = useActionState(saveModelPrice.bind(null, id), null);
  const form = useFirstMistake(state);

  return (
    <form ref={form} action={action} noValidate>
      <fieldset>
        {/* The title above the form says it for the eyes. */}
        <legend className="sr-only">
          {t("title")} {t("of", { model: modelId })}
        </legend>
        {official ? (
          <p className="mb-4">
              {t("official", {
                date: format.dateTime(new Date(`${official.readOn}T00:00:00Z`), {
                  timeZone: "UTC",
                  dateStyle: "long",
                }),
              })}{" "}
              <a
                href={official.source}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-touch items-center font-bold text-action underline underline-offset-4"
              >
                {t("source")}
                <span className="sr-only">&nbsp;{t("newTab")}</span>
              </a>
          </p>
        ) : price ? (
          <p className="mb-4">{t("typed")}</p>
        ) : null}
        <div className={styles.priceFields}>
          {(["input", "output"] as const).map((field) => (
            <Field
              key={field}
              // Every model has the same two fields, so their ids need its id.
              name={`${field}-${id}`}
              label={t(field)}
              error={state?.errors[field]}
            >
              {(props) => (
                <input
                  {...props}
                  name={field}
                  inputMode="decimal"
                  autoComplete="off"
                  maxLength={12}
                  defaultValue={state?.values[field] ?? (price ? priceText(price[field]) : "")}
                />
              )}
            </Field>
          ))}
        </div>
      </fieldset>
      <div className={styles.save}>
        <SubmitButton variant="secondary" pending={t("pending")} className="max-sm:w-full">
          {t("submit")}
        </SubmitButton>
        <p role="status">{state?.saved && !isPending ? t("saved") : null}</p>
      </div>
    </form>
  );
}
