import { useTranslations } from "next-intl";
import Link from "next/link";
import { PageIntro } from "@/components/layout/page-intro";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";

export default function StaffNotFound() {
  const t = useTranslations("staff.notFound");
  return (
    <PageIntro title={t("title")} body={t("body")}>
      <Button asChild>
        <Link href={site.links.staff}>{t("back")}</Link>
      </Button>
    </PageIntro>
  );
}
