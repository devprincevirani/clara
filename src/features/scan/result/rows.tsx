import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Tag } from "@/components/ui/tag";
import type { ResultItem } from "@/features/ingredients/result";
import { splitName } from "@/features/ingredients/short-name";
import { needsLook } from "./filters";
import { ItemTags } from "./item-tags";
import { ItemTitle, usePercent } from "./item-title";
import { useResult } from "./result-context";
import styles from "./rows.module.css";
import { Thumb } from "./thumb";
import { useExplanation } from "./use-explanation";
import { useWarnings } from "./use-warnings";

type RowProps = {
  item: ResultItem;
  /** A phone shows it only when the person asks for the whole list. */
  later: boolean;
  onCorrect: (item: ResultItem, name: string) => void;
};

function Row({ item, later, onCorrect }: RowProps) {
  const t = useTranslations("details");
  const { result, nameOf, recordOf } = useResult();
  const explanation = useExplanation();
  const percent = usePercent()(item);
  const warnings = useWarnings()(recordOf(item));
  const { otherName } = splitName(nameOf(item));

  return (
    <li
      data-item={item.key}
      data-later={later || undefined}
      className={styles.row}
      data-look={needsLook(item) || undefined}
    >
      <span data-picture className={styles.thumb}>
        <Thumb item={item} />
      </span>
      <div className={styles.name}>
        <ItemTitle item={item} className={styles.open!} />
        {otherName ? <p>{otherName}</p> : null}
      </div>
      <div className={styles.explanation}>
        <p>{explanation(item, true)}</p>
        {warnings.map((warning) => (
          <p key={warning} className={styles.caution}>
            <TriangleAlert aria-hidden />
            {warning}
          </p>
        ))}
        {item.status === "suggestion" ? (
          <div className={styles.answers}>
            {item.ingredientIds.map((id) => {
              const name = result.details[id]!.displayName;
              return (
                <Button key={id} variant="secondary" onClick={() => onCorrect(item, name)}>
                  {t("useSuggestion", { name })}
                </Button>
              );
            })}
          </div>
        ) : null}
      </div>
      <div className={styles.tags}>
        {percent ? <Tag>{percent.onLabel}</Tag> : null}
        <ItemTags item={item} groups />
      </div>
    </li>
  );
}

type RowsProps = Pick<RowProps, "onCorrect"> & {
  items: ResultItem[];
  /** What a phone does not show yet. */
  later: ResultItem[];
};

/** Every ingredient once, with all that needs no tap to read. */
export function Rows({ items, later, onCorrect }: RowsProps) {
  return (
    <ul className={styles.rows}>
      {items.map((item) => (
        <Row
          key={item.key}
          item={item}
          later={later.includes(item)}
          onCorrect={onCorrect}
        />
      ))}
    </ul>
  );
}
