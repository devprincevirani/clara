import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { factText } from "@/features/ingredients/facts";
import { listRecords, loadRecord } from "@/features/ingredients/records/repository";
import { listUnknown } from "@/features/ingredients/records/unknown";
import { loadAllRecords } from "@/features/staff/overview";
import { TileFront } from "@/features/staff/record-tile";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";
import type { PickerRecord } from "@/features/staff/unknown/record-picker";
import { WordDesk } from "@/features/staff/unknown/word-desk";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.unknown");
  return { title: t("pageTitle") };
}

type UnknownWordsPageProps = {
  /** "written": the record that a word has now. The screen itself reads "word". */
  searchParams: Promise<{ written?: string | string[] }>;
};

export default async function UnknownWordsPage({ searchParams }: UnknownWordsPageProps) {
  await requireStaff("records.edit");
  const [{ written }, groups, words, all, names] = await Promise.all([
    searchParams,
    getTranslations("allergenGroups"),
    listUnknown(db),
    loadAllRecords(db, await getLocale()),
    listRecords(db),
  ]);
  const namesOf = new Map(names.map((record) => [record.slug, record.names]));
  const isNew = typeof written === "string" ? await loadRecord(db, written) : null;

  const records = all.map(
    (record): PickerRecord => ({
      slug: record.slug,
      name: record.displayName,
      names: (namesOf.get(record.slug) ?? []).filter((name) => name !== record.displayName),
      insNumber: record.insNumber,
      explanation: factText(record, "WHAT") ?? "",
      allergens: record.allergens.map((group) => groups(group)),
      isChecked: record.status === "VERIFIED",
      tile: <TileFront record={record} withAllergens />,
    }),
  );

  return (
    <StaffTexts of={["unknown"]}>
      <WordDesk
        words={words}
        records={records}
        written={
          isNew && isNew.status !== "VERIFIED"
            ? { slug: isNew.slug, name: isNew.displayName }
            : null
        }
        nextRecord={all.find(({ status }) => status !== "VERIFIED")?.slug ?? null}
      />
    </StaffTexts>
  );
}
