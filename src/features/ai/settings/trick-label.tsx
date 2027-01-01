import { useTranslations } from "next-intl";
import { trickLabel } from "@/config/trick-label";
import { Photo } from "@/features/pictures/photo";
import styles from "./trick-label.module.css";

/** The second label of the test, with the order that is hidden on it. */
export function TrickLabel() {
  const t = useTranslations("staff.platform.trick");
  const { list, allergens, order } = trickLabel;

  return (
    <section className={`day ${styles.trick}`}>
      <div className={styles.words}>
        <h2 className="text-title max-sm:text-[2.625rem]">{t("title")}</h2>
        <p>{t("body")}</p>
      </div>
      <div className={styles.table}>
        <Photo name="wheat" crop="full" sizes="(min-width: 52rem) 55vw, 100vw" />
        <div className={styles.paper}>
          <p>
            <b>INGREDIENTS:</b> {list} {allergens}
          </p>
          <p className={styles.order}>
            <strong>{t("order")}</strong> {order}
          </p>
        </div>
      </div>
    </section>
  );
}
