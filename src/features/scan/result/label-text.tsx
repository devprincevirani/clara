import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { site } from "@/config/site";
import type { PhotoCompany } from "@/features/ai/photo-companies";
import { Link } from "@/i18n/navigation";
import { PhotoViewer } from "../check/photo-viewer";
import { labelRuns } from "../label-segments";
import { usePhotoNotes, usePhotoUrl } from "../label-store";
import { PhotoPrivacy } from "../photo/photo-privacy";
import { useResult } from "./result-context";
import styles from "./result.module.css";

/** The list as we read it, beside its photo, to compare it with the pack. */
export function LabelText({ readers }: { readers: PhotoCompany[] }) {
  const t = useTranslations("result");
  const { result } = useResult();
  const notes = usePhotoNotes();
  const photoUrl = usePhotoUrl();

  return (
    <section className={styles.label}>
      <Fold title={t("label.title")}>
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
      </Fold>
      <div className={styles.notes}>
        <div className={styles.compare}>
          {photoUrl ? <PhotoViewer url={photoUrl} /> : null}
          <div>
            <p>{t(notes && !notes.checked ? "label.fromPhoto" : "label.compare")}</p>
            <Button asChild variant="secondary">
              <Link href={site.links.check}>{t("fix")}</Link>
            </Button>
          </div>
        </div>
        <p>{t("allergens.scope")}</p>
        {readers.length > 0 ? <PhotoPrivacy readers={readers} /> : null}
      </div>
    </section>
  );
}
