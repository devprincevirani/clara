import type { Metadata } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { Container } from "@/components/layout/container";
import { PageIntro } from "@/components/layout/page-intro";
import { exampleLabel } from "@/config/example-label";
import { Contact } from "@/features/about/contact";
import { countRecords } from "@/features/about/count-records";
import { Steps } from "@/features/about/steps";
import { Sources } from "@/features/home/sources";
import { explainLabel } from "@/features/ingredients/explain-label";
import { db } from "@/lib/db";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as Locale, namespace: "about" });
  return { title: t("title"), description: t("intro") };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // Staff can check and change the records at any time.
  await connection();

  const t = await getTranslations("about");
  const [{ result }, count] = await Promise.all([
    explainLabel(db, exampleLabel, locale),
    countRecords(db),
  ]);

  return (
    <>
      <PageIntro short title={t("title")} body={t("intro")} photo="soy" />
      <Steps example={result} count={count} />
      <div className="day py-20 lg:py-32">
        <Container className="space-y-20 lg:space-y-28">
          <Sources />
          <section className="grid gap-x-[5vw] gap-y-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <h2 className="text-heading">{t("who.title")}</h2>
            <div className="space-y-2 text-xl text-ink-soft">
              <Contact withQuestion />
              <p>{t("who.pictures")}</p>
            </div>
          </section>
        </Container>
      </div>
    </>
  );
}
