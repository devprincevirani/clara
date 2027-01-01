import { useFormatter, useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import type { ResultItem } from "@/features/ingredients/result";
import { useResult } from "./result-context";
import { WarningTag } from "./warning-tag";

type ItemTagsProps = {
  item: ResultItem;
  /** Also says which allergen it is. */
  groups?: boolean;
};

/** What kind of ingredient this is, in one or two words each. */
export function ItemTags({ item, groups = false }: ItemTagsProps) {
  const t = useTranslations("result.tags");
  const groupName = useTranslations("allergenGroups");
  const format = useFormatter();
  const record = useResult().recordOf(item);
  const unsure = item.status === "suggestion" || item.status === "conflict";

  return (
    <span className="flex flex-wrap gap-1.5">
      {unsure ? <Tag tone="notice">{t("check")}</Tag> : null}
      {item.allergens.length > 0 ? (
        <Tag tone="notice">
          {groups
            ? t("allergenGroup", {
                names: format.list(item.allergens.map((group) => groupName(group)), {
                  type: "unit",
                }),
              })
            : t("allergen")}
        </Tag>
      ) : null}
      <WarningTag record={record} />
      {record?.isAddedSugar ? <Tag>{t("addedSugar")}</Tag> : null}
      {record?.kind === "ADDITIVE" ? <Tag>{t("additive")}</Tag> : null}
      {record?.insNumber ? (
        <Tag>{t("ins", { number: record.insNumber })}</Tag>
      ) : null}
      {item.status === "looking" ? <Tag>{t("looking")}</Tag> : null}
      {record || unsure || item.status === "looking" ? null : <Tag>{t("unknown")}</Tag>}
      {record?.foundByAi ? <Tag>{t("foundByAi")}</Tag> : null}
    </span>
  );
}
