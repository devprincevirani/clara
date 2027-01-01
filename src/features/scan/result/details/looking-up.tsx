import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { lookupPlaces } from "@/config/lookup-places";
import type { ResultItem } from "@/features/ingredients/result";
import styles from "./details.module.css";
import looks from "./looking-up.module.css";

/** Not in our records. Clara looks in the official sources at this moment. */
export function LookingUp({ item }: { item: ResultItem }) {
  const t = useTranslations("result.looking");
  const details = useTranslations("details");

  return (
    <section className={styles.message}>
      <h3>{t("title")}</h3>
      <p>{t("body")}</p>
      <ul className={looks.places}>
        {lookupPlaces.map(({ id, name }, place) => (
          <li key={id} style={{ "--place": place } as CSSProperties}>
            <b>{name}</b> <span>{t(`places.${id}`)}</span>
          </li>
        ))}
      </ul>
      <p>{t("meanwhile")}</p>
      {item.allergens.length === 0 ? <p>{details("couldBeAllergen")}</p> : null}
    </section>
  );
}
