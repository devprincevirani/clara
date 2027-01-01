"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useActionState, useState } from "react";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import { limits } from "@/config/limits";
import type { PhotoLimits } from "@/features/scan/photo-limit";
import { saveLimits } from "./actions";
import { limitsInput } from "./form-input";
import { dollars } from "./money";
import styles from "./usage.module.css";
import { useFirstMistake } from "./use-first-mistake";

type LimitsFormProps = {
  now: PhotoLimits;
  /** What a photo really cost in the last days. Null when we do not know it. */
  costPerPhoto: number | null;
  /** How many days that were. */
  days: number;
};

export function LimitsForm({ now, costPerPhoto, days }: LimitsFormProps) {
  const t = useTranslations("staff.usage.limits");
  const format = useFormatter();
  const [state, action, isPending] = useActionState(saveLimits, null);
  const [perDay, setPerDay] = useState(String(now.photosPerDay));
  const form = useFirstMistake(state);

  // Follows what is typed, so you see the cost before you save.
  const typed = limitsInput.shape.photosPerDay.safeParse(perDay);
  const photos = typed.success ? typed.data : 0;
  const fullDay = (costPerPhoto ?? 0) * photos;

  return (
    <form ref={form} action={action} noValidate className={styles.limitFields}>
      <Field
        name="photosPerVisitor"
        label={t("visitor")}
        hint={t("visitorHint", { times: limits.visitorsPerAddress })}
        error={state?.errors.photosPerVisitor}
      >
        {(props) => (
          <input
            {...props}
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            defaultValue={state?.values.photosPerVisitor ?? now.photosPerVisitor}
          />
        )}
      </Field>
      <Field
        name="photosPerDay"
        label={t("site")}
        hint={t("siteHint")}
        error={state?.errors.photosPerDay}
      >
        {(props) => (
          <input
            {...props}
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            // The field keeps its own text, also when it was typed before the page was ready.
            defaultValue={state?.values.photosPerDay ?? now.photosPerDay}
            onChange={(event) => setPerDay(event.target.value)}
          />
        )}
      </Field>
      {fullDay > 0 ? (
        <p className={styles.fullDay}>
          {t("fullDay", { photos, days, cost: format.number(fullDay, dollars(fullDay)) })}
        </p>
      ) : null}
      <div className={styles.save}>
        <SubmitButton size="large" pending={t("pending")} className="max-sm:w-full">
          {t("submit")}
        </SubmitButton>
        {/* Always there, so that a screen reader hears every change. */}
        <p role="status">{state?.saved && !isPending ? t("saved") : null}</p>
      </div>
    </form>
  );
}
