import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { lookupPlaces } from "@/config/lookup-places";
import { useCalm } from "@/lib/use-calm";
import styles from "./looking.module.css";

/** How long each name stays. Long enough to read it. */
const everyMs = 1700;

/** Says where Clara looks at this moment: one official source after another. */
export function Looking() {
  const t = useTranslations("result.looking");
  const calm = useCalm();
  const [at, setAt] = useState(0);

  useEffect(() => {
    if (calm) return;
    const timer = setInterval(
      () => setAt((now) => (now + 1) % lookupPlaces.length),
      everyMs,
    );
    return () => clearInterval(timer);
  }, [calm]);

  return (
    <span className={styles.looking}>
      <span className={calm ? undefined : "sr-only"}>{t("short")}</span>
      {calm ? null : (
        <span aria-hidden>
          {t("in")}
          <span key={at} className={styles.name}>
            {lookupPlaces[at]!.name}
          </span>
        </span>
      )}
    </span>
  );
}
