import { Search } from "lucide-react";
import { ingredientPhotos } from "@/config/pictures";
import type { ResultItem } from "@/features/ingredients/result";
import { Photo } from "@/features/pictures/photo";
import { cn } from "@/lib/cn";
import { needsLook } from "./filters";
import { useResult } from "./result-context";
import styles from "./thumb.module.css";

/**
 * A very small picture of one ingredient. Without a photo it has the INS number
 * or the first letter, and "?" when we do not know it. The name is beside it or
 * in its label. It fills the nearest box that has "relative".
 */
export function Thumb({ item }: { item: ResultItem }) {
  const record = useResult().recordOf(item);
  const picture = record && ingredientPhotos[record.slug];
  if (picture) return <Photo name={picture.name} crop="thumb" />;

  return (
    <span
      aria-hidden
      className={cn(
        styles.thumb,
        record && styles.known,
        needsLook(item) && styles.look,
      )}
    >
      {record ? (
        (record.insNumber ?? record.displayName[0])
      ) : item.status === "looking" ? (
        <Search className={styles.looking} />
      ) : (
        "?"
      )}
    </span>
  );
}
