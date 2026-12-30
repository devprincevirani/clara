import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { emptyForm } from "@/features/ingredients/records/form";
import { listDocuments, listRecords } from "@/features/ingredients/records/repository";
import { listUnknown } from "@/features/ingredients/records/unknown";
import { RecordForm } from "@/features/staff/records/form/record-form";
import { RecordTexts } from "@/features/staff/records/record-texts";
import { requireStaff } from "@/features/staff/session";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.recordForm");
  return { title: t("newTitle") };
}

/** A word that still waits for an answer. */
async function loadWord(id: unknown) {
  if (!z.uuid().safeParse(id).success) return null;
  return (await listUnknown(db)).find((word) => word.id === id) ?? null;
}

type NewRecordPageProps = { searchParams: Promise<{ word?: string | string[] }> };

/** An empty form, or one for a word that Clara did not know. */
export default async function NewRecordPage({ searchParams }: NewRecordPageProps) {
  await requireStaff("records.edit");
  const [t, word, documents, records] = await Promise.all([
    getTranslations("staff.recordForm"),
    searchParams.then((search) => loadWord(search.word)),
    listDocuments(db),
    listRecords(db),
  ]);

  return (
    <RecordTexts>
      <RecordForm
        key={word?.id}
        title={t("newTitle")}
        intro={
          word ? <p className="mt-2 text-lg">{t("fromLabel", { word: word.sample })}</p> : null
        }
        initial={emptyForm(word?.sample)}
        opened={null}
        forWord={word !== null}
        documents={documents}
        records={records}
        remove={null}
      />
    </RecordTexts>
  );
}
