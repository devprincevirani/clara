import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { photoReaderNames } from "@/features/ai/photo-readers";
import { ScanPhoto } from "@/features/scan/photo/scan-photo";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/scan">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "photo",
  });
  return { title: t("title") };
}

export default async function ScanPage({ params }: PageProps<"/[locale]/scan">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // An admin can change the models at any time, so ask for every visit.
  await connection();

  const t = await getTranslations("photo");
  const readers = await photoReaderNames();
  if (readers.length > 0) return <ScanPhoto readers={readers} />;

  return (
    <PageIntro title={t("title")} body={t("problems.unavailable")}>
      <Button asChild size="large">
        <Link href={site.links.scanType}>{t("type")}</Link>
      </Button>
    </PageIntro>
  );
}
