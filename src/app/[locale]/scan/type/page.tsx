import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageIntro } from "@/components/layout/page-intro";
import { site } from "@/config/site";
import { LabelForm } from "@/features/scan/label-form";
import { Link } from "@/i18n/navigation";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/scan/type">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale: locale as Locale,
    namespace: "scan",
  });
  return { title: t("title") };
}

export default async function TypePage({ params }: PageProps<"/[locale]/scan/type">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);

  const t = await getTranslations("scan");

  return (
    <PageIntro title={t("title")} body={t("intro")}>
      <LabelForm />
      <Link
        href={site.links.scan}
        className="mt-4 inline-flex min-h-touch items-center font-semibold text-action underline underline-offset-4"
      >
        {t("photoInstead")}
      </Link>
    </PageIntro>
  );
}
