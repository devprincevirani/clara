import { getTranslations, setRequestLocale } from "next-intl/server";
import type { Locale } from "next-intl";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const t = await getTranslations("home");
  const common = await getTranslations("common");

  return (
    <PageIntro title={t("title")} body={t("intro")}>
      <Button asChild size="large" className="w-full sm:w-auto">
        <Link href={site.links.scan}>{common("scanLabel")}</Link>
      </Button>
    </PageIntro>
  );
}
