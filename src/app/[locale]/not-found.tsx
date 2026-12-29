import { useTranslations } from "next-intl";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("notFound");
  const common = useTranslations("common");

  return (
    <PageIntro title={t("title")} body={t("body")}>
      <Button asChild>
        <Link href={site.links.home}>{common("backHome")}</Link>
      </Button>
    </PageIntro>
  );
}
