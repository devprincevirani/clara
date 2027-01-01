import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "./result-context";
import styles from "./result.module.css";

type ListEndProps = {
  items: ResultItem[];
  /** How many of them a phone does not show yet. */
  later: number;
  onShowAll: () => void;
};

/** Below the ingredients: the rest of a long list, and what nobody has checked. */
export function ListEnd({ items, later, onShowAll }: ListEndProps) {
  const t = useTranslations("result.ingredients");
  const { recordOf } = useResult();
  const notChecked = items.filter((item) => recordOf(item)?.status === "UNVERIFIED").length;

  return (
    <div className={styles.end}>
      {later > 0 ? (
        <Button
          variant="secondary"
          size="large"
          onClick={onShowAll}
          className="w-full lg:hidden"
        >
          {t("showAll", { total: items.length, more: later })}
        </Button>
      ) : null}
      {notChecked > 0 ? <p>{t("notChecked", { count: notChecked })}</p> : null}
    </div>
  );
}
