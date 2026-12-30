import { useTranslations } from "next-intl";
import type { AdditiveClass } from "@/config/additive-classes";
import { ingredientPhotos, photos, type PhotoName } from "@/config/pictures";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "../result-context";
import styles from "./details.module.css";

/** The job that a photo shows, when it does not show the additive itself. */
const jobInPhoto: Partial<Record<PhotoName, AdditiveClass>> = {
  bread: "raising-agent",
  caramel: "colour",
  oilwater: "emulsifier",
  yellow: "colour",
};

/** Says what the large photo shows, when it is not the ingredient itself. */
export function Caption({ item }: { item: ResultItem }) {
  const t = useTranslations("details");
  const pictures = useTranslations("pictures");
  const jobs = useTranslations("additiveClasses");
  const record = useResult().recordOf(item);
  const picture = record && ingredientPhotos[record.slug];
  const lines: string[] = [];

  if (!picture) lines.push(t("labelSays"));
  if (picture?.shows === "source") lines.push(pictures("source"));
  if (picture?.shows === "job") {
    // With several jobs, the one on this label can be another one.
    const job = record!.functionalClasses.length > 1 && jobInPhoto[picture.name];
    lines.push(
      job ? t("photoJob", { job: jobs(job).toLowerCase() }) : pictures("job"),
    );
  }
  if (picture && photos[picture.name].tinted) lines.push(pictures("tinted"));
  if (lines.length === 0) return null;

  return (
    <p data-late className={styles.caption}>
      {lines.join(" ")}
    </p>
  );
}
