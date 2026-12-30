import { useTranslations } from "next-intl";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { ingredientPhotos } from "@/config/pictures";
import { site } from "@/config/site";
import type { IngredientDetails } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { useTileWords } from "@/features/pictures/item-picture";
import { Photo } from "@/features/pictures/photo";
import { cn } from "@/lib/cn";
import styles from "./start.module.css";

/** The longest word decides how large the letters can be. */
const longestWord = (words: string) =>
  Math.max(...words.split(/[\s-]+/).map(({ length }) => length), 4);

/** The main thing to do: the next record that nobody has checked. */
export function NextRecord({ record }: { record: IngredientDetails | null }) {
  const t = useTranslations("staff.home.next");
  const tileWords = useTileWords();

  if (!record) {
    return (
      <div className={cn(styles.next, styles.nextPhoto)}>
        <Photo name="bread" crop="full" sizes="(min-width: 48rem) 50vw, 100vw" eager />
        <h2 className={cn(styles.nextName, styles.nextDone)}>{t("done")}</h2>
      </div>
    );
  }
  const { name } = splitName(record.displayName);
  const photo = ingredientPhotos[record.slug];
  const words = photo ? name : tileWords(record);

  return (
    <Link
      href={site.links.record(record.slug)}
      className={cn(styles.next, photo ? styles.nextPhoto : styles.nextWords)}
    >
      {photo ? (
        <Photo name={photo.name} crop="full" sizes="(min-width: 48rem) 50vw, 100vw" eager />
      ) : null}
      <span>
        <span
          className={styles.nextName}
          style={{ "--longest": longestWord(words) } as CSSProperties}
        >
          {words}
        </span>
        {words === name ? null : <span className={styles.nextOther}>{name}</span>}
      </span>
      <Button asChild size="large" className={styles.nextButton}>
        <span>{t("check")}</span>
      </Button>
    </Link>
  );
}
