import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { TextPage } from "@/components/layout/text-page";
import { strong } from "@/components/ui/strong";
import { Contact, rulesChangedOn } from "@/features/about/contact";
import { PhotoAnswer } from "@/features/about/photo-answer";
import { photoCompanies } from "@/features/ai/photo-companies";
import { loadPhotoLimits } from "@/features/scan/photo-limit";
import { db } from "@/lib/db";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "privacy" });
  return { title: t("title"), description: t("intro") };
}

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // An admin can change the AI companies and the limit at any time.
  await connection();

  const t = await getTranslations("privacy");
  const [companies, { photosPerVisitor }] = await Promise.all([
    photoCompanies(),
    loadPhotoLimits(db),
  ]);

  return (
    <TextPage
      title={t("title")}
      intro={t("intro")}
      photo="peanut"
      contents={t("contents")}
      parts={[
        {
          id: "photo",
          title: t("photo.title"),
          text: <PhotoAnswer companies={companies} />,
        },
        {
          id: "list",
          title: t("list.title"),
          text: (
            <>
              <p>{t.rich("list.body", strong)}</p>
              <p>{t.rich("list.unknown", strong)}</p>
            </>
          ),
        },
        {
          id: "count",
          title: t("count.title"),
          text: (
            <>
              <p>{t.rich("count.body", { ...strong, max: photosPerVisitor })}</p>
              <p>{t("count.address")}</p>
            </>
          ),
        },
        { id: "use", title: t("use.title"), text: <p>{t.rich("use.body", strong)}</p> },
        {
          id: "helpers",
          title: t("helpers.title"),
          text: <p>{t.rich("helpers.body", strong)}</p>,
        },
        {
          id: "rights",
          title: t("rights.title"),
          text: (
            <>
              <p>{t.rich("rights.body", strong)}</p>
              <Contact />
              <p>{t("rights.staff")}</p>
            </>
          ),
        },
      ]}
      end={t("changed", { date: rulesChangedOn })}
    />
  );
}
