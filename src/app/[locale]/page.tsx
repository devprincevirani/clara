import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { connection } from "next/server";
import { Container } from "@/components/layout/container";
import { exampleLabel } from "@/config/example-label";
import { photoReaderNames } from "@/features/ai/photo-readers";
import { About } from "@/features/home/about";
import { LiveExample } from "@/features/home/live-example";
import { StartBlock } from "@/features/home/start-block";
import { explainLabel } from "@/features/ingredients/explain-label";
import { db } from "@/lib/db";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // Staff can change the models and the records at any time.
  await connection();

  const t = await getTranslations("home");
  const [readers, { result }] = await Promise.all([
    photoReaderNames(),
    explainLabel(db, exampleLabel, locale),
  ]);

  return (
    <>
      <section className="bg-tint">
        <Container className="grid grid-cols-1 gap-12 py-10 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:py-12">
          <div className="animate-rise lg:self-center">
            <h1 className="max-w-xl text-display font-bold">{t("title")}</h1>
            <p className="mt-5 max-w-lg text-xl text-ink-soft">{t("intro")}</p>
            <StartBlock readers={readers} />
          </div>
          <LiveExample result={result} />
        </Container>
      </section>
      <About />
    </>
  );
}
