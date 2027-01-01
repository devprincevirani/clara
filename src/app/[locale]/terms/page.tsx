import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { TextPage } from "@/components/layout/text-page";
import { Contact, rulesChangedOn } from "@/features/about/contact";

const rules = ["label", "advice", "checked", "age", "fair", "changes"] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/terms">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "terms" });
  return { title: t("title"), description: t("intro") };
}

export default async function TermsPage({ params }: PageProps<"/[locale]/terms">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  const t = await getTranslations("terms");
  const who = await getTranslations("about.who");

  return (
    <TextPage
      title={t("title")}
      intro={t("intro")}
      photo="wheat"
      parts={[
        ...rules.map((id) => ({
          id,
          title: t(`${id}.title`),
          text: <p>{t(`${id}.body`)}</p>,
        })),
        {
          id: "who",
          title: who("title"),
          text: <Contact withQuestion />,
        },
      ]}
      end={t("changed", { date: rulesChangedOn })}
    />
  );
}
