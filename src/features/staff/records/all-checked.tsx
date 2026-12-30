import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { RecordPicture, type PicturedRecord } from "./record-picture";
import styles from "./review.module.css";

/** On a wide screen: the number of columns that leaves the smallest gap at the end. */
function columnsFor(count: number) {
  const gap = (columns: number) => (columns - (count % columns)) % columns;
  return [10, 9, 8, 7].reduce((best, columns) => (gap(columns) < gap(best) ? columns : best));
}

/** The end of the stack: every picture, and the good news. */
export function AllChecked({ records }: { records: (PicturedRecord & { slug: string })[] }) {
  const t = useTranslations("staff.record");
  return (
    <section className={styles.finished}>
      <div>
        <h1 className="max-w-4xl text-title">{t("allChecked", { total: records.length })}</h1>
        <p className="mt-4 max-w-xl text-xl text-ink-soft">{t("allCheckedBody")}</p>
      </div>
      <ul aria-hidden style={{ "--columns": columnsFor(records.length) } as CSSProperties}>
        {records.map((record, place) => (
          <li key={record.slug} style={{ "--place": place } as CSSProperties}>
            <RecordPicture record={record} />
          </li>
        ))}
      </ul>
    </section>
  );
}
