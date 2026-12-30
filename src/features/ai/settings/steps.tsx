import { useTranslations } from "next-intl";
import styles from "./steps.module.css";

const steps = ["choose", "key", "test"] as const;

/** The three steps from no platform to a model that works. */
export function Steps({ now }: { now: (typeof steps)[number] }) {
  const t = useTranslations("staff.steps");
  const place = steps.indexOf(now);

  return (
    <ol className={styles.steps}>
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={index === place ? "step" : undefined}
          data-reached={index < place ? "done" : index === place ? "now" : undefined}
        >
          {t(step)}
        </li>
      ))}
    </ol>
  );
}
