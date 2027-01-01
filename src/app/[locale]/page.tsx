import type { Viewport } from "next";
import type { Locale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { after, connection } from "next/server";
import { exampleLabel } from "@/config/example-label";
import { Additives } from "@/features/home/additives";
import { Allergens } from "@/features/home/allergens";
import styles from "@/features/home/home.module.css";
import { Limits } from "@/features/home/limits";
import { LiveExample } from "@/features/home/live-example";
import { StartBlock } from "@/features/home/start-block";
import { explainLabel } from "@/features/ingredients/explain-label";
import { Croissant } from "@/features/pictures/croissant";
import { openPhotoCompanies } from "@/features/scan/open-photo-companies";
import { forgetOldCounts } from "@/features/scan/photo-limit";
import { db } from "@/lib/db";

/** The bar of the phone's browser gets the colour of this dark page. */
export const viewport: Viewport = {
  themeColor: "#12141b",
};

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale as Locale);
  // Staff can change the models and the records at any time.
  await connection();
  // Any visit deletes them, as the privacy page says.
  after(() => forgetOldCounts(db));

  const t = await getTranslations("home");
  const [readers, { result }] = await Promise.all([
    openPhotoCompanies(),
    explainLabel(db, exampleLabel, locale),
  ]);

  return (
    <div data-night-page>
      <section className={styles.hero}>
        <div className={styles.start}>
          <h1 className={styles.title}>{t("title")}</h1>
          <StartBlock readers={readers} />
        </div>
        <div className={styles.food}>
          {/* On a phone it is larger than its row, and lies behind the words. */}
          <Croissant className="max-lg:-inset-y-[38%] sm:max-lg:-top-[76%] sm:max-lg:-bottom-[48%] sm:max-lg:left-[18%]" />
        </div>
        <LiveExample result={result} />
      </section>
      <Additives />
      <Allergens />
      <Limits />
    </div>
  );
}
