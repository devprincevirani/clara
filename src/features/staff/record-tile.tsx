import { useFormatter, useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import { ingredientPhotos } from "@/config/pictures";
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
          <span className={styles.checkedMark}>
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

/** The other side, for a short look with the mouse: who says it, and is it checked? */
export function TileBack({ record }: RecordProps) {
  const t = useTranslations("staff.wall");
  const tags = useTranslations("result.tags");
  const groups = useTranslations("allergenGroups");
  const format = useFormatter();
  const publishers = [...new Set(record.sources.map(({ publisher }) => publisher))];

  return (
    <>
      <strong>{record.displayName}</strong>
      <span>
        {record.status === "VERIFIED" && record.verifiedAt
          ? t("checkedOn", {
              date: format.dateTime(new Date(record.verifiedAt), { dateStyle: "long" }),
            })
          : record.foundByAi
            ? tags("foundByAi")
            : t("notChecked")}
      </span>
      {record.allergens.length > 0 ? (
        <Tag tone="notice">
          {tags("allergen")}: {record.allergens.map((group) => groups(group)).join(", ")}
        </Tag>
      ) : null}
      <span>
        {t("sources", { count: record.sources.length })} {publishers.join(", ")}
      </span>
    </>
  );
}
