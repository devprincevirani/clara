import type { Metadata } from "next";
import { getFormatter, getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { listRecords } from "@/features/ingredients/records/repository";
import { AllChecked } from "@/features/staff/records/all-checked";
import { loadRecordPage } from "@/features/staff/records/load-record-page";
import { FactPairs } from "@/features/staff/records/fact-pairs";
import { OpenSource } from "@/features/staff/records/open-source";
import { RecordCard } from "@/features/staff/records/record-card";
import { RecordPicture } from "@/features/staff/records/record-picture";
import { Review } from "@/features/staff/records/review";
import styles from "@/features/staff/records/review.module.css";
import { reviewOrder } from "@/features/staff/records/review-order";
import { SourcePlaces } from "@/features/staff/records/source-places";
import { StaffTexts } from "@/features/staff/staff-texts";
import { db } from "@/lib/db";

type RecordPageProps = { params: Promise<{ slug: string }> };

/** So many of the next cards look out behind the one on top. */
const inSight = 2;

export async function generateMetadata({ params }: RecordPageProps): Promise<Metadata> {
  const { record } = await loadRecordPage((await params).slug);
  return { title: record.displayName };
}

/** One record beside its sources. A person compares them. */
export default async function RecordPage({ params }: RecordPageProps) {
  const { record } = await loadRecordPage((await params).slug);
  const [t, format, records] = await Promise.all([
    getTranslations("staff.record"),
    getFormatter(),
    listRecords(db),
  ]);
  const { waiting, next, previous, checked, total } = reviewOrder(records, record.slug);
  const { slug, displayName, version, verifiedAt, verifiedBy, sources } = record;
  const { names, variantOf } = record;
  // What AI wrote stands beside the words of its source, so that a person compares both.
  const hasPairs = record.facts.some(({ quote }) => quote !== null);
  const date = verifiedAt && format.dateTime(new Date(verifiedAt), { dateStyle: "long" });

  return (
    <StaffTexts of={["record"]}>
      <Review
        key={slug}
        slug={slug}
        name={displayName}
        version={version}
        hasSource={sources.length > 0}
        checkedBy={
          record.status !== "VERIFIED" || !date
            ? null
            : verifiedBy
              ? t("checkedBy", { name: verifiedBy, date })
              : t("checkedOn", { date })
        }
        checked={checked}
        total={total}
        next={next}
        previous={previous}
        card={
          <RecordCard
            record={{
              ...record,
              // The first one is the name that stands above.
              names: names.slice(1),
              variantOf: variantOf?.name ?? null,
            }}
            heading="h1"
            withoutSentences={hasPairs}
          />
        }
        behind={waiting.slice(0, inSight).map((item, place) => (
          <div
            key={item.slug}
            aria-hidden
            className={styles.behind}
            style={{ "--step": place + 1 } as CSSProperties}
          >
            <RecordPicture record={item} />
          </div>
        ))}
        hasPairs={hasPairs}
        sources={
          hasPairs ? <FactPairs facts={record.facts} /> : <SourcePlaces sources={sources} />
        }
        openSource={<OpenSource sources={sources} />}
        finished={waiting.length === 0 ? <AllChecked records={records} /> : null}
      />
    </StaffTexts>
  );
}
