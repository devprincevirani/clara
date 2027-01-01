import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { ingredientPhotos } from "@/config/pictures";
import { allItems } from "@/features/ingredients/build-result";
import { factText } from "@/features/ingredients/facts";
import type { IngredientDetails, LabelResult, ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { ItemPicture } from "@/features/pictures/item-picture";
import { Photo } from "@/features/pictures/photo";
import { SourceLink } from "@/features/scan/result/record-source";
import styles from "./steps.module.css";

type Step = "photo" | "match" | "explain" | "check";

type Food = { item: ResultItem; record: IngredientDetails | undefined };

/** The first ingredients of our example label, as Clara finds them today. */
function foodsOf({ items, ingredients, details }: LabelResult): Food[] {
  const byKey = new Map(allItems(items).map((item) => [item.key, item]));
  return ingredients.slice(0, 6).flatMap((key) => {
    const item = byKey.get(key);
    if (!item) return [];
    const [id] = item.status === "matched" ? item.ingredientIds : [];
    return [{ item, record: id ? details[id] : undefined }];
  });
}

/** Every ingredient is found, or its tile says that we have no record. */
function Foods({ foods }: { foods: Food[] }) {
  const tags = useTranslations("result.tags");

  return (
    <ul className={styles.foods}>
      {foods.map(({ item, record }) => {
        const hasPhoto = record && ingredientPhotos[record.slug];
        return (
          <li key={item.key}>
            <ItemPicture item={item} record={record} />
            <span className={hasPhoto ? styles.name : "sr-only"}>
              {splitName(item.name).name}
            </span>
            {record ? null : <span className={styles.name}>{tags("unknown")}</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** One record as a shopper reads it: its photo, the words and the source. */
function Record({ record }: { record: IngredientDetails }) {
  const pictures = useTranslations("pictures");
  const picture = ingredientPhotos[record.slug];
  const { name, otherName } = splitName(record.displayName);

  return (
    <>
      {picture ? (
        <Photo name={picture.name} crop="full" sizes="(min-width: 64rem) 50vw, 100vw" />
      ) : null}
      <div className={styles.record}>
        <h3 className={styles.recordName}>
          {name} {otherName ? <span>({otherName})</span> : null}
        </h3>
        <p>{factText(record, "WHAT")}</p>
        {picture && picture.shows !== "itself" ? <p>{pictures(picture.shows)}</p> : null}
        {record.sources.slice(0, 1).map((source) => (
          <SourceLink key={source.url} {...source} />
        ))}
      </div>
    </>
  );
}

type StepsProps = {
  /** What Clara says about our example label. */
  example: LabelResult;
  count: { total: number; checked: number };
};

/** From a photo to an explanation, with the real records of today. */
export function Steps({ example, count }: StepsProps) {
  const t = useTranslations("about");
  const foods = foodsOf(example);
  const explained = foods.find(({ record }) => record && ingredientPhotos[record.slug]);

  const pictures: Record<Step, ReactNode> = {
    photo: (
      // eslint-disable-next-line @next/next/no-img-element -- already small, see scripts/make-pictures.ts
      <img src="/pictures/label/pack.webp" alt="" className={styles.pack} />
    ),
    match: <Foods foods={foods} />,
    explain: explained?.record ? <Record record={explained.record} /> : null,
    check: <p className={styles.count}>{t("count", count)}</p>,
  };

  return (
    <ol>
      {(Object.keys(pictures) as Step[]).map((step) => (
        <li key={step} className={styles.step}>
          <div className={styles.words}>
            <h2 className="text-title">{t(`steps.${step}.title`)}</h2>
            <p className="mt-4 max-w-lg text-xl text-ink-soft lg:mt-5">
              {t(`steps.${step}.body`)}
            </p>
          </div>
          <div className={styles.picture}>{pictures[step]}</div>
        </li>
      ))}
    </ol>
  );
}
