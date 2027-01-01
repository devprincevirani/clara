import { TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { Tag } from "@/components/ui/tag";
import { warningOf } from "@/features/ingredients/facts";
import type { IngredientDetails } from "@/features/ingredients/result";

/** Says on a tile that the details have a warning, or a point to check. */
export function WarningTag({ record }: { record: IngredientDetails | undefined }) {
  const t = useTranslations("result.tags");
  const warning = record && warningOf(record);
  if (!warning) return null;
  return (
    <Tag tone="notice">
      <TriangleAlert aria-hidden className="mr-1 inline size-4 align-[-0.15em]" />
      {t(warning)}
    </Tag>
  );
}
