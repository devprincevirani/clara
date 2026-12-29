import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageIntro } from "@/components/layout/page-intro";
import { LabelForm } from "@/features/scan/label-form";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/scan">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "scan",
  });
  return { title: t("title") };
}

export default async function ScanPage({ params }: PageProps<"/[locale]/scan">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const t = await getTranslations("scan");

  return (
    <PageIntro title={t("title")} body={t("intro")}>
      <LabelForm />
    </PageIntro>
  );
}
