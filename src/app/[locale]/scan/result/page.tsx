import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { openPhotoCompanies } from "@/features/scan/open-photo-companies";
import { ResultView } from "@/features/scan/result/result-view";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/scan/result">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "result",
  });
  return { title: t("title"), robots: { index: false } };
}

export default async function ResultPage({
  params,
}: PageProps<"/[locale]/scan/result">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  await connection();
  return <ResultView readers={await openPhotoCompanies()} />;
}
