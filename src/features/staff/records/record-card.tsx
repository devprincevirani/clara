import { useFormatter, useTranslations } from "next-intl";
import type { CSSProperties, ReactNode } from "react";
import { Tag } from "@/components/ui/tag";
import type { StaffRecord } from "@/features/ingredients/records/repository";
import { splitName } from "@/features/ingredients/short-name";
import { AllergenPicture } from "@/features/pictures/allergen-picture";
import styles from "./card.module.css";
import { onlyNamePicture, PhotoNote, RecordPicture } from "./record-picture";

/** What the card needs. The form makes it from what the person has typed. */
export type CardRecord = Omit<
  StaffRecord,
  "id" | "slug" | "version" | "name" | "names" | "kind" | "variantOf" | "sources" | "verifiedAt" | "verifiedBy" | "facts" | "foundByAi"
> & {
  slug: string | null;
  kind: StaffRecord["kind"] | null;
  /** Without the main name. */
  names: string[];
  /** The name of the general record. */
  variantOf: string | null;
  foundByAi?: boolean;
};

type RecordCardProps = {
  record: CardRecord;
  /** "h1" when the page is about this record. */
  heading: "h1" | "h3";
  /** Only what a shopper reads, without the names on labels. */
  forShoppers?: boolean;
  /** The sentences stand beside the card, each with its source. */
  withoutSentences?: boolean;
};

/** One record as a card: the large picture, and what a shopper reads. */
export function RecordCard({
  record,
  heading,
  forShoppers = false,
  withoutSentences = false,
}: RecordCardProps) {
  return (
    <div className={styles.holder}>
      <div className={styles.card}>
        {withoutSentences && onlyNamePicture(record) ? null : (
          <div className={styles.picture}>
            <RecordPicture record={record} />
            <PhotoNote slug={record.slug} />
          </div>
        )}
        <div className={`day ${styles.words}`}>
          <Name name={record.displayName} heading={heading} />
          <Tags record={record} />
          {record.allergens.length > 0 ? <Allergens groups={record.allergens} /> : null}
          <Facts
            record={
              withoutSentences
                ? { ...record, explanation: null, purpose: null, caution: null }
                : record
            }
          />
          {forShoppers ? null : <StaffFacts record={record} />}
        </div>
      </div>
    </div>
  );
}

/** As large as its longest word allows. */
function Name({ name, heading: Heading }: { name: string; heading: "h1" | "h3" }) {
  const t = useTranslations("staff.record");
  const { name: short, otherName } = splitName(name.trim() || t("noName"));
  const longest = Math.max(5, ...short.split(/[\s-]+/).map((word) => word.length));

  return (
    <Heading
      // Gets the focus when the next record comes, so that it is read out.
      tabIndex={Heading === "h1" ? -1 : undefined}
      className={styles.name}
      style={{ "--longest": longest } as CSSProperties}
      data-empty={!name.trim() || undefined}
    >
      {short}
      {otherName ? <span> {otherName}</span> : null}
    </Heading>
  );
}

function Tags({ record }: { record: CardRecord }) {
  const t = useTranslations("staff.record");
  const tags = useTranslations("result.tags");
  return (
    <p className={styles.tags}>
      <Tag tone={record.status === "VERIFIED" ? "strong" : "info"}>
        {record.foundByAi
          ? tags("foundByAi")
          : t(record.status === "VERIFIED" ? "checked" : "notChecked")}
      </Tag>
      {record.kind === "ADDITIVE" ? <Tag>{tags("additive")}</Tag> : null}
      {record.insNumber ? <Tag>{tags("ins", { number: record.insNumber })}</Tag> : null}
      {record.isAddedSugar ? <Tag>{tags("addedSugar")}</Tag> : null}
    </p>
  );
}

function Allergens({ groups }: { groups: CardRecord["allergens"] }) {
  const t = useTranslations("details");
  const always = useTranslations("result.allergens");
  const groupName = useTranslations("allergenGroups");
  const format = useFormatter();
  return (
    <div className={styles.allergen}>
      <div>
        <AllergenPicture group={groups[0]!} />
      </div>
      <div>
        <p>{t("allergen")}</p>
        <p className={styles.group}>
          {format.list(groups.map((group) => groupName(group)), { type: "unit" })}
        </p>
        <p>{always("always")}</p>
      </div>
    </div>
  );
}

function Fact({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <dt>{title}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function Facts({ record }: { record: Omit<CardRecord, "explanation"> & { explanation: string | null } }) {
  const staff = useTranslations("staff.record");
  const t = useTranslations("details");
  const tags = useTranslations("result.tags");
  const jobName = useTranslations("additiveClasses");
  const format = useFormatter();
  const jobs = format.list(
    record.functionalClasses.map((job) => jobName(job).toLowerCase()),
    { type: "unit" },
  );

  return (
    <dl className={styles.facts}>
      {record.explanation === null ? null : (
        <Fact title={t("whatItIs")} className={record.explanation ? undefined : styles.empty}>
          {record.explanation || staff("nothingYet")}
        </Fact>
      )}
      {record.purpose ? <Fact title={t("whyUsed")}>{record.purpose}</Fact> : null}
      {jobs ? (
        <Fact title={t("jobs")}>{jobs.charAt(0).toUpperCase() + jobs.slice(1)}</Fact>
      ) : null}
      {record.caution ? (
        <Fact title={t("caution")} className={styles.caution}>
          {record.caution}
        </Fact>
      ) : null}
      {record.isAddedSugar ? (
        <Fact title={tags("addedSugar")}>{t("addedSugar")}</Fact>
      ) : null}
    </dl>
  );
}

/** Shoppers do not read this, but it decides which label words lead here. */
function StaffFacts({ record }: { record: CardRecord }) {
  const t = useTranslations("staff.record");
  const format = useFormatter();
  return (
    <dl className={styles.staff}>
      <Fact title={t("names")}>
        {record.names.length > 0
          ? format.list(record.names, { type: "unit" })
          : t("noNames")}
      </Fact>
      {record.variantOf ? <Fact title={t("variantOf")}>{record.variantOf}</Fact> : null}
    </dl>
  );
}
