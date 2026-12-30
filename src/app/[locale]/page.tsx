import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "next-intl";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { ExampleButton } from "@/features/scan/example-button";
import { Link } from "@/i18n/navigation";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const t = await getTranslations("home");

  return (
    <PageIntro title={t("title")} body={t("intro")}>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild size="large">
          <Link href={site.links.scan}>{t("scan")}</Link>
        </Button>
        <Button asChild variant="secondary" size="large">
          <Link href={site.links.scanType}>{t("type")}</Link>
        </Button>
        <ExampleButton variant="secondary" size="large">
          {t("example")}
        </ExampleButton>
      </div>
    </PageIntro>
  );
}
