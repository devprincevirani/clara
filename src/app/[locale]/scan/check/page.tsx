import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckView } from "@/features/scan/check/check-view";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/scan/check">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "check",
  });
  return { title: t("title") };
}

export default async function CheckPage({
  params,
}: PageProps<"/[locale]/scan/check">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  return <CheckView />;
}
