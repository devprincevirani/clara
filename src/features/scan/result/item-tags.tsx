import { useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "./result-context";

/** What kind of ingredient this is, in one or two words each. */
export function ItemTags({ item }: { item: ResultItem }) {
  const t = useTranslations("result.tags");
  const record = useResult().recordOf(item);
  const unsure = item.status === "suggestion" || item.status === "conflict";

  return (
    <span className="flex flex-wrap gap-1.5">
      {unsure ? <Tag tone="notice">{t("check")}</Tag> : null}
      {item.allergens.length > 0 ? <Tag tone="notice">{t("allergen")}</Tag> : null}
      {record?.isAddedSugar ? <Tag>{t("addedSugar")}</Tag> : null}
      {record?.kind === "ADDITIVE" ? <Tag>{t("additive")}</Tag> : null}
      {record?.insNumber ? (
        <Tag tone="quiet">{t("ins", { number: record.insNumber })}</Tag>
      ) : null}
      {!record && !unsure ? <Tag tone="quiet">{t("unknown")}</Tag> : null}
    </span>
  );
}
