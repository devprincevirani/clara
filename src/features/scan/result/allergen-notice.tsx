import { useFormatter, useTranslations } from "next-intl";
import { Notice } from "@/components/ui/notice";
import { useResult } from "./result-context";

export function AllergenNotice() {
  const t = useTranslations("result.allergens");
  const groupName = useTranslations("allergenGroups");
  const format = useFormatter();
  const { result } = useResult();
  const { present, possible } = result.allergens;
  const unsure = result.unknown.length + result.toCheck.length;

  return (
    <Notice title={t("title")}>
      {present.length === 0 ? <p>{t("noneFound")}</p> : null}
      <ul className="space-y-2.5">
        {present.map(({ group, foundIn, declaredOnLabel }) => (
          <li key={group}>
            <strong className="block text-xl font-bold">{groupName(group)}</strong>
            {foundIn.length > 0
              ? t("foundIn", { names: format.list(foundIn) })
              : t("declaredOnly")}{" "}
            {foundIn.length > 0 && declaredOnLabel ? t("declared") : null}
          </li>
        ))}
      </ul>
      {possible.length > 0 ? (
        <p className="mt-3">
          {t("possible", {
            names: format.list(possible.map((group) => groupName(group))),
          })}
        </p>
      ) : null}
      {unsure > 0 ? (
        <p className="mt-3">{t("unsure", { count: unsure })}</p>
      ) : null}
      <p className="mt-4 text-lg font-bold">{t("always")}</p>
      <p className="mt-1 text-base">{t("scope")}</p>
    </Notice>
  );
}
