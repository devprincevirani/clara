import { ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FactSource, IngredientDetails } from "@/features/ingredients/result";

export function SourceLink({ publisher, url, section }: FactSource) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-touch items-center gap-2 font-semibold text-action underline underline-offset-4"
    >
      {publisher}: {section}
      <ExternalLink aria-hidden className="size-4 shrink-0" />
    </a>
  );
}

/** Whether a person has compared the record with its source. */
export function CheckedStatus({ record }: { record: IngredientDetails }) {
  const t = useTranslations("details");
  return record.status === "VERIFIED" && record.verifiedAt
    ? t("checked", { date: new Date(record.verifiedAt) })
    : t(record.foundByAi ? "foundByAiLong" : "notChecked");
}
