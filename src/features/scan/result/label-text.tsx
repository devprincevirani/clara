import { useFormatter, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { PhotoViewer } from "../check/photo-viewer";
import { labelRuns } from "../label-segments";
import { usePhotoNotes, usePhotoUrl } from "../label-store";
import type { FilteredItems } from "./filters";
import { useResult } from "./result-context";
import styles from "./result.module.css";

type LabelTextProps = { items: FilteredItems; readers: string[] };

/** The list as we read it, beside its photo, to compare it with the pack. */
export function LabelText({ items, readers }: LabelTextProps) {
  const t = useTranslations("result");
  const photo = useTranslations("photo");
  const format = useFormatter();
  const { result, recordOf } = useResult();
  const notes = usePhotoNotes();
  const photoUrl = usePhotoUrl();
  const notChecked = items.all.filter(
    (item) => recordOf(item)?.status === "UNVERIFIED",
  ).length;

  return (
    <section className={styles.label}>
      <div>
        <h2>{t("label.title")}</h2>
        <p className={styles.list}>
          {labelRuns(result.items).map(({ item, before, text, after }, index) => (
            <span key={index}>
              {before}
              {item && item.allergens.length > 0 ? <strong>{text}</strong> : text}
              {after}
            </span>
          ))}
        </p>
        {result.statements.map(({ text }, index) => (
          <p key={index} className={styles.statement}>
            {text}
          </p>
        ))}
      </div>
      <div className={styles.notes}>
        <div className={styles.compare}>
          {photoUrl ? <PhotoViewer url={photoUrl} /> : null}
          <div>
            <p>{t(notes && !notes.checked ? "label.fromPhoto" : "label.compare")}</p>
            <Button asChild variant="secondary">
              <Link href={site.links.check}>{t("change")}</Link>
            </Button>
          </div>
        </div>
        {notChecked > 0 ? <p>{t("ingredients.notChecked", { count: notChecked })}</p> : null}
        <p>{t("allergens.scope")}</p>
        {readers.length > 0 ? (
          <p>
            {photo("privacy", { names: format.list(readers, { type: "disjunction" }) })}
          </p>
        ) : null}
      </div>
    </section>
  );
}
