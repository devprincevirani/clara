import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { removeRecord } from "@/features/ingredients/records/actions";
import { toForm } from "@/features/ingredients/records/form";
import { listDocuments, listRecords } from "@/features/ingredients/records/repository";
import formStyles from "@/features/staff/records/form/form.module.css";
import { RecordForm } from "@/features/staff/records/form/record-form";
import { loadRecordPage } from "@/features/staff/records/load-record-page";
import { RecordTexts } from "@/features/staff/records/record-texts";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

type ChangePageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: ChangePageProps): Promise<Metadata> {
  const { record } = await loadRecordPage((await params).slug);
  const t = await getTranslations("staff.recordForm");
  return { title: t("changeTitle", { name: record.displayName }) };
}

/** The same form, filled with one record. */
export default async function ChangeRecordPage({ params }: ChangePageProps) {
  const { staff, record } = await loadRecordPage((await params).slug);
  const [t, common, documents, records] = await Promise.all([
    getTranslations("staff.recordForm"),
    getTranslations("staff"),
    listDocuments(db),
    listRecords(db),
  ]);
  const { slug, version, status, displayName } = record;

  return (
    <RecordTexts>
      <RecordForm
        title={t("changeTitle", { name: record.name })}
        intro={null}
        initial={toForm(record)}
        opened={{ slug, version, isChecked: status === "VERIFIED" }}
        forWord={false}
        documents={documents}
        records={records}
        remove={
          can(staff.role, "records.remove") ? (
            <section className={formStyles.remove}>
              <h2 className="text-[1.625rem]">{t("remove.title")}</h2>
              <p className="mt-1 mb-4 max-w-prose text-ink-soft">{t("remove.body")}</p>
              <ConfirmButton
                label={t("remove.button")}
                title={t("remove.confirmTitle", { name: displayName })}
                body={t("remove.body")}
                cancel={common("cancel")}
                action={removeRecord.bind(null, slug)}
              />
            </section>
          ) : null
        }
      />
    </RecordTexts>
  );
}
