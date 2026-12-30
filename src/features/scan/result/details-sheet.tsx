import { ExternalLink } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import type {
  IngredientDetails,
  ResultItem,
} from "@/features/ingredients/result";
import { Link } from "@/i18n/navigation";
import { useEditLink } from "../label-store";
import { useResult } from "./result-context";

function Fact({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-base font-semibold text-ink-soft">{title}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}

/** What our record says. Every sentence comes from the database. */
function RecordFacts({ record }: { record: IngredientDetails }) {
  const t = useTranslations("details");

  return (
    <>
      <Fact title={t("whatItIs")}>
        {record.explanation}
        {record.isAddedSugar ? ` ${t("addedSugar")}` : null}
      </Fact>
      {record.purpose ? (
        <Fact title={t("whyUsed")}>{record.purpose}</Fact>
      ) : null}
      {record.caution ? (
        <Fact title={t("caution")}>{record.caution}</Fact>
      ) : null}
      <Fact title={t("sources")}>
        <ul className="space-y-3">
          {record.sources.map(({ publisher, title, url, section }) => (
            <li key={`${url} ${section}`}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-touch items-center gap-2 font-semibold text-action underline underline-offset-4"
              >
                {publisher}: {section}
                <ExternalLink aria-hidden className="size-4 shrink-0" />
              </a>
              <span className="block text-base text-ink-soft">{title}</span>
            </li>
          ))}
        </ul>
      </Fact>
    </>
  );
}

/** Its jobs and number, and whether a person has checked the record. */
function RecordHeader({ record }: { record: IngredientDetails }) {
  const t = useTranslations("details");
  const className = useTranslations("additiveClasses");
  const facts = [
    ...record.functionalClasses.map((slug) => className(slug)),
    ...(record.insNumber ? [t("ins", { number: record.insNumber })] : []),
  ];

  return (
    <div className="mb-5 space-y-3">
      {facts.length > 0 ? (
        <p className="font-semibold">{facts.join(" · ")}</p>
      ) : null}
      <p className="rounded-control bg-surface p-3 text-base">
        {record.status === "VERIFIED" && record.verifiedAt
          ? t("checked", { date: new Date(record.verifiedAt) })
          : t("notChecked")}
      </p>
    </div>
  );
}

type DetailsSheetProps = {
  item: ResultItem | null;
  onClose: () => void;
  /** The user confirms that the label says another name. */
  onCorrect: (item: ResultItem, name: string) => void;
};

export function DetailsSheet({ item, onClose, onCorrect }: DetailsSheetProps) {
  const t = useTranslations("details");
  const groupName = useTranslations("allergenGroups");
  const className = useTranslations("additiveClasses");
  const format = useFormatter();
  const editLink = useEditLink();
  const { result, nameOf, recordOf } = useResult();
  if (!item) return null;

  const record = recordOf(item);
  const candidates = item.ingredientIds.flatMap(
    (id) => result.details[id] ?? [],
  );

  return (
    <Sheet open onClose={onClose} title={nameOf(item)}>
      {record ? <RecordHeader record={record} /> : null}
      <dl className="space-y-5">
        {record ? null : (
          <div>
            <dt className="text-xl font-bold">
              {item.status === "suggestion"
                ? t("suggestionTitle")
                : item.status === "conflict"
                  ? t("conflictTitle")
                  : t("unknownTitle")}
            </dt>
            <dd className="mt-1">
              {item.status === "suggestion"
                ? t("suggestionBody")
                : item.status === "conflict"
                  ? t("conflictBody", {
                      names: format.list(
                        candidates.map(({ displayName }) => displayName),
                      ),
                    })
                  : item.status === "group"
                    ? t("classOnlyBody")
                    : t("unknownBody")}
              {item.status === "suggestion"
                ? candidates.map(({ id, displayName }) => (
                    <Button
                      key={id}
                      className="mt-4 w-full"
                      onClick={() => onCorrect(item, displayName)}
                    >
                      {t("useSuggestion", { name: displayName })}
                    </Button>
                  ))
                : null}
              {item.status === "conflict" ? (
                <Button asChild variant="secondary" className="mt-4 w-full">
                  <Link href={editLink}>{t("changeText")}</Link>
                </Button>
              ) : null}
            </dd>
          </div>
        )}
        <Fact title={t("onLabel")}>“{item.text}”</Fact>
        {!record && item.labelClass ? (
          <Fact title={t("job")}>{className(item.labelClass)}</Fact>
        ) : null}
        {item.allergens.length > 0 ? (
          <Fact title={t("allergen")}>
            <strong className="font-bold">
              {format.list(item.allergens.map((group) => groupName(group)))}
            </strong>
            {record ? null : (
              <span className="block">{t("nameSaysAllergen")}</span>
            )}
          </Fact>
        ) : null}
        {record ? <RecordFacts record={record} /> : null}
      </dl>
    </Sheet>
  );
}
