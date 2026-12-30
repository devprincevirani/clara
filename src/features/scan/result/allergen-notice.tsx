import { useFormatter, useTranslations } from "next-intl";
import { Notice } from "@/components/ui/notice";
import { usePhotoNotes } from "../label-store";
import { useResult } from "./result-context";

export function AllergenNotice() {
  const t = useTranslations("result.allergens");
  const groupName = useTranslations("allergenGroups");
  const format = useFormatter();
  const { result } = useResult();
  const { present, possible } = result.allergens;
  const notes = usePhotoNotes();
  const lineMissing =
    notes && !notes.checked && !result.statements.some(({ kind }) => kind === "contains");
  const unsure = result.unknown.length + result.toCheck.length;

  return (
    <Notice title={t("title")}>
      {present.length === 0 ? <p>{t("noneFound")}</p> : null}
      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {present.map(({ group, foundIn }) => (
          <li key={group}>
            <strong className="block text-xl font-bold">{groupName(group)}</strong>
            {foundIn.length > 0
              ? t("foundIn", { names: format.list(foundIn) })
              : t("declaredOnly")}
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
      {lineMissing ? <p className="mt-3">{t("lineMissing")}</p> : null}
      {unsure > 0 ? (
        <p className="mt-3">{t("unsure", { count: unsure })}</p>
      ) : null}
      <p className="mt-4 text-lg font-bold">{t("always")}</p>
      <p className="mt-1 text-base">{t("scope")}</p>
    </Notice>
  );
}
