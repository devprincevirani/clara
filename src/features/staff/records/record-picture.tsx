import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import { ingredientPhotos, photos } from "@/config/pictures";
import type { StaffRecord } from "@/features/ingredients/records/repository";
import { splitName } from "@/features/ingredients/short-name";
import { Stage } from "@/features/pictures/stage";
import styles from "./card.module.css";

export type PicturedRecord = Pick<
  StaffRecord,
  "displayName" | "functionalClasses" | "insNumber"
> & {
  /** Null: a new record, so there is no photo of it yet. */
  slug: string | null;
  isAddedSugar?: boolean;
};

const photoOf = (slug: string | null) => (slug ? ingredientPhotos[slug] : undefined);

/** There is nothing to show but the name, and that stands below the picture too. */
export const onlyNamePicture = (record: PicturedRecord) =>
  !photoOf(record.slug) &&
  record.functionalClasses.length === 0 &&
  !record.insNumber &&
  !record.isAddedSugar;

/**
 * The large picture of a record: a real photo, or else what it does in large
 * letters. It fills the nearest box that has "relative".
 */
export function RecordPicture({ record }: { record: PicturedRecord }) {
  const jobs = useTranslations("additiveClasses");
  const tags = useTranslations("result.tags");
  const t = useTranslations("staff.record");
  const photo = photoOf(record.slug);
  if (photo) return <Stage name={photo.name} sizes="(min-width: 75rem) 30vw, 100vw" />;

  const { functionalClasses, insNumber, isAddedSugar, displayName } = record;
  const { name } = splitName(displayName);
  const lines =
    functionalClasses.length > 0
      ? functionalClasses.map((job) => jobs(job))
      : [isAddedSugar ? tags("addedSugar") : name.trim() || t("noPhoto")];
  const words = lines.flatMap((line) => line.split(/[\s-]+/));

  return (
    <div
      aria-hidden
      className={styles.poster}
      style={
        {
          "--longest": Math.max(5, ...words.map((word) => word.length)),
          "--lines": Math.max(1, words.length),
          "--digits": Math.max(3, insNumber?.length ?? 0),
        } as CSSProperties
      }
    >
      <div>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        {insNumber ? <span className={styles.number}>{insNumber}</span> : null}
      </div>
    </div>
  );
}

/** Says what the photo shows, when it is not the ingredient itself. */
export function PhotoNote({ slug }: { slug: string | null }) {
  const t = useTranslations("pictures");
  const photo = photoOf(slug);
  if (!photo) return null;
  const notes = [
    photo.shows === "itself" ? null : t(photo.shows),
    photos[photo.name].tinted ? t("tinted") : null,
  ].filter(Boolean);
  return notes.length > 0 ? <p className={styles.note}>{notes.join(" ")}</p> : null;
}
