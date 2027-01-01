import { useFormatter, useTranslations } from "next-intl";
import { useId, useState, type CSSProperties } from "react";
import type { IngredientFact } from "@/features/ingredients/result";
import { Proof } from "./said";
import styles from "./limit.module.css";

const weights = { least: 10, most: 100, start: 60 };

/**
 * How much a day. Official limits often count for each kilogram of the body,
 * which nobody can imagine. So the person moves the weight, and reads the sum.
 */
export function Limit({ fact }: { fact: IngredientFact }) {
  const t = useTranslations("details");
  const format = useFormatter();
  const [weight, setWeight] = useState(weights.start);
  const id = useId();
  const { mgPerKg } = fact;
  const amount = mgPerKg === null ? "" : format.number(mgPerKg * weight);

  return (
    <>
      <p>{fact.text}</p>
      {mgPerKg === null ? null : (
        <div className={styles.sum}>
          <p>
            <strong>{t("milligrams", { amount })}</strong>{" "}
            <label htmlFor={id}>{t("forWeight", { weight })}</label>
          </p>
          <input
            id={id}
            type="range"
            min={weights.least}
            max={weights.most}
            value={weight}
            aria-valuetext={t("weightSays", { weight, amount })}
            style={
              {
                "--at":
                  (weight - weights.least) / (weights.most - weights.least),
              } as CSSProperties
            }
            onChange={({ target }) => setWeight(target.valueAsNumber)}
          />
          <p aria-hidden className={styles.ends}>
            <span>{t("kilograms", { weight: weights.least })}</span>
            <span>{t("moveWeight")}</span>
            <span>{t("kilograms", { weight: weights.most })}</span>
          </p>
        </div>
      )}
      <Proof facts={[fact]} />
    </>
  );
}
