"use client";

import { useTranslations } from "next-intl";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { RadioCards } from "@/components/ui/radio-cards";
import { aiPlatforms } from "@/config/ai-platforms";
import { setBilling } from "../actions";

type Answer = "free" | "paid";

type BillingChoiceProps = { platformId: string; billingOn: boolean };

/**
 * Only for Google: its rules are different for a key without billing. We cannot
 * look that up, so the admin has to say it. A choice is saved at once.
 */
export function BillingChoice({ platformId, billingOn }: BillingChoiceProps) {
  const t = useTranslations("staff.platform.billing");
  const newTab = useTranslations("staff.key")("newTab");
  const [answer, setAnswer] = useState<Answer>(billingOn ? "paid" : "free");
  const [said, setSaid] = useState<"saved" | "failed" | null>(null);
  /** Draws the choice again when it has to go back to the old answer. */
  const [failures, setFailures] = useState(0);
  const [, start] = useTransition();

  function choose(next: Answer) {
    const before = answer;
    setAnswer(next);
    setSaid(null);
    start(async () => {
      try {
        await setBilling(platformId, next === "paid");
        start(() => setSaid("saved"));
      } catch (error) {
        unstable_rethrow(error);
        start(() => {
          setAnswer(before);
          setFailures((count) => count + 1);
          setSaid("failed");
        });
      }
    });
  }

  return (
    <div className="mt-8">
      <RadioCards
        key={failures}
        name="billing"
        legend={t("question")}
        value={answer}
        onChange={choose}
        options={(["free", "paid"] as const).map((value) => ({
          value,
          label: t(value),
          hint: t(`${value}Hint`),
        }))}
      />
      <p role="status" className={said ? "mt-3 text-lg font-bold" : undefined}>
        {said ? t(said) : null}
      </p>
      <p className="mt-3 max-w-prose">{t("honest")}</p>
      {answer === "free" ? (
        <>
          <p className="mt-5 font-bold">{t("rules")}</p>
          <ul className="mt-2 grid max-w-prose list-disc gap-1.5 pl-5">
            <li>{t("improve")}</li>
            <li>{t("europe")}</li>
          </ul>
        </>
      ) : (
        <p className="mt-5">{t("noRules")}</p>
      )}
      <a
        href={aiPlatforms.GOOGLE.dataPage}
        target="_blank"
        rel="noreferrer"
        className="mt-1 inline-flex min-h-touch items-center font-bold text-action underline underline-offset-4"
      >
        {t("source")}
        <span className="sr-only">&nbsp;{newTab}</span>
      </a>
    </div>
  );
}
