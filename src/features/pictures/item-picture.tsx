import { useTranslations } from "next-intl";
import { ingredientPhotos } from "@/config/pictures";
import type { IngredientDetails, ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { mainJob } from "./main-job";
import { Photo } from "./photo";
import { WordsTile } from "./words-tile";

/** The words for a known ingredient without a photo: its job, number or name. */
export function useTileWords() {
  const jobs = useTranslations("additiveClasses");
  const tags = useTranslations("result.tags");

  return (
    record: Pick<IngredientDetails, "displayName" | "functionalClasses" | "insNumber">,
    labelClass: ResultItem["labelClass"] = null,
  ) => {
    const job = mainJob(record.functionalClasses, labelClass);
    if (job) return jobs(job);
    if (record.insNumber) return tags("ins", { number: record.insNumber });
    return splitName(record.displayName).name;
  };
}

type ItemPictureProps = Pick<
  React.ComponentProps<typeof Photo>,
  "crop" | "sizes" | "eager" | "className"
> & {
  item: ResultItem;
  record: IngredientDetails | undefined;
};

/**
 * The picture of one ingredient of a label. Not known: its own name, never a
 * photo that we only guess. It fills the nearest box that has "relative".
 */
export function ItemPicture({ item, record, className, ...photo }: ItemPictureProps) {
  const words = useTileWords();
  if (!record) return <WordsTile words={item.name} className={className} />;

  const picture = ingredientPhotos[record.slug];
  if (picture) return <Photo name={picture.name} className={className} {...photo} />;
  return <WordsTile known words={words(record, item.labelClass)} className={className} />;
}
