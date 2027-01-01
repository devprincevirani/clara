import { useTranslations } from "next-intl";
import { exampleLabel } from "@/config/example-label";
import { cn } from "@/lib/cn";
import { Photo } from "@/features/pictures/photo";
import styles from "./sample-label.module.css";

/** The picture of our own label. A model reads it in every test. */
export const sampleFile = "/pictures/label/sample.webp";

export function SampleLabel({ className }: { className?: string }) {
  const t = useTranslations("staff.sample");
  return (
    <div data-label className={cn(styles.label, className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts */}
      <img
        src={sampleFile}
        alt={t("alt", { label: exampleLabel })}
        width={1636}
        height={532}
      />
      {/* Only seen while a model is reading it. */}
      <i aria-hidden className={styles.beam} />
    </div>
  );
}

/** The label on a table of cocoa beans, with what it is for. */
export function SampleTable() {
  const t = useTranslations("staff.sample");
  return (
    <div className={`night ${styles.table}`}>
      <Photo name="cocoa" crop="full" sizes="(min-width: 56rem) 45vw, 100vw" eager />
      <div className={styles.lying}>
        <SampleLabel />
      </div>
      <p className={styles.use}>{t("use")}</p>
    </div>
  );
}
