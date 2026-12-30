import { useFormatter, useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import { ingredientPhotos, photos } from "@/config/pictures";
import type { IngredientDetails } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { useTileWords } from "@/features/pictures/item-picture";
import { mainJob } from "@/features/pictures/main-job";
import { Photo } from "@/features/pictures/photo";
import { WordsTile } from "@/features/pictures/words-tile";
import styles from "./start.module.css";

type RecordProps = { record: IngredientDetails };

type TileFrontProps = RecordProps & {
  /** Names the allergens on the tile. On the wall only its filter does it. */
  withAllergens?: boolean;
};

/** What everybody sees first: the photo or the job, and the name. */
export function TileFront({ record, withAllergens = false }: TileFrontProps) {
  const t = useTranslations("staff.wall");
  const tags = useTranslations("result.tags");
  const jobs = useTranslations("additiveClasses");
  const groups = useTranslations("allergenGroups");
  const tileWords = useTileWords();

  const { name } = splitName(record.displayName);
  const photo = ingredientPhotos[record.slug];
  const job = mainJob(record.functionalClasses, null);
  const words = tileWords(record);
  const large = words === name && record.isAddedSugar ? tags("addedSugar") : words;

  return (
    <>
      {photo ? (
        <Photo name={photo.name} />
      ) : (
        <WordsTile known words={large} />
      )}
      <span className={photo ? styles.onPhoto : styles.caption}>
        {record.allergens.length > 0 ? (
          <span className={withAllergens ? undefined : styles.allergens}>
            <Tag tone="notice">
              {withAllergens ? (
                <span className="sr-only">{tags("allergen")}: </span>
              ) : null}
              {record.allergens.map((group) => groups(group)).join(", ")}
            </Tag>
          </span>
        ) : null}
        {record.status === "VERIFIED" ? (
          <span>
            <Tag tone="strong">{t("checked")}</Tag>
          </span>
        ) : null}
        {/* The large words already say it when there is no photo. */}
        <span className={!photo && large === name ? "sr-only" : styles.name}>
          {name}
        </span>
        {photo && job ? <span className={styles.job}>{jobs(job)}</span> : null}
        {!job && record.functionalClasses.length > 1 ? (
          <span className={styles.job}>
            {t("jobs", { count: record.functionalClasses.length })}
          </span>
        ) : null}
      </span>
    </>
  );
}

/** The other side: what the record says, and whether a person checked it. */
export function TileBack({ record }: RecordProps) {
  const t = useTranslations("staff.wall");
  const tags = useTranslations("result.tags");
  const jobs = useTranslations("additiveClasses");
  const groups = useTranslations("allergenGroups");
  const pictures = useTranslations("pictures");
  const format = useFormatter();

  const photo = ingredientPhotos[record.slug];
  const aboutPhoto = photo
    ? [
        photo.shows === "itself" ? null : pictures(photo.shows),
        photos[photo.name].tinted ? pictures("tinted") : null,
      ].filter(Boolean)
    : [];
  const publishers = [...new Set(record.sources.map(({ publisher }) => publisher))];

  return (
    <>
      <h3 className="text-[2rem] leading-[0.95] lg:text-[2.25rem]">
        {record.displayName}
      </h3>
      <p className="flex flex-wrap gap-1.5">
        {record.allergens.map((group) => (
          <Tag key={group} tone="notice">
            {`${tags("allergen")}: ${groups(group)}`}
          </Tag>
        ))}
        {record.kind === "ADDITIVE" ? <Tag>{tags("additive")}</Tag> : null}
        {record.insNumber ? <Tag>{tags("ins", { number: record.insNumber })}</Tag> : null}
        {record.isAddedSugar ? <Tag>{tags("addedSugar")}</Tag> : null}
      </p>
      {record.functionalClasses.length > 0 ? (
        <p>{record.functionalClasses.map((job) => jobs(job)).join(", ")}</p>
      ) : null}
      {aboutPhoto.length > 0 ? <p>{aboutPhoto.join(" ")}</p> : null}
      <p>
        {t("sources", { count: record.sources.length })} {publishers.join(", ")}
      </p>
      <p className="mt-auto text-[1.75rem] font-extrabold leading-none tracking-tight [font-stretch:78%]">
        {record.status === "VERIFIED" && record.verifiedAt
          ? t("checkedOn", {
              date: format.dateTime(new Date(record.verifiedAt), { dateStyle: "long" }),
            })
          : t("notChecked")}
      </p>
    </>
  );
}
