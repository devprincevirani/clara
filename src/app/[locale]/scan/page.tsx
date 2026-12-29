import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";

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
  const common = await getTranslations("common");

  return (
    <PageIntro title={t("title")} body={t("notReady")}>
      <Button asChild variant="secondary">
        <Link href={site.links.home}>{common("backHome")}</Link>
      </Button>
    </PageIntro>
  );
}
