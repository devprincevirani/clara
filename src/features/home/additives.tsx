import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { Compare } from "@/features/pictures/compare";
import { Photo } from "@/features/pictures/photo";
import { ColourClip } from "./colour-clip";
import styles from "./home.module.css";

/** Three jobs of additives that a photo can show. */
export function Additives() {
  const t = useTranslations("home.additives");
  const jobs = useTranslations("additiveClasses");
  const compare = useTranslations("pictures.compare");

  return (
    <section className="day py-20 lg:py-32">
      <Container className="mb-10 lg:mb-16">
        <h2 className="text-title">{t("title")}</h2>
        <p className="mt-4 max-w-xl text-xl text-ink-soft">{t("intro")}</p>
      </Container>
      <Compare className={styles.compare} />
      <div className={styles.jobText}>
        <h3 className="text-heading">{jobs("emulsifier")}</h3>
        <p className="max-w-2xl text-xl">{compare("text")}</p>
      </div>
      <div className={styles.pair}>
        <div>
          <div className={styles.picture}>
            <Photo name="bread" crop="full" sizes="(min-width: 64rem) 55vw, 100vw" />
          </div>
          <div className="px-gutter lg:pr-0">
            <h3 className="mt-5 text-heading">{jobs("raising-agent")}</h3>
            <p className="mt-2 max-w-xl text-xl">{t("raising")}</p>
          </div>
        </div>
        <div>
          <div className={styles.picture}>
            <ColourClip />
          </div>
          <div className="px-gutter lg:pl-0">
            <h3 className="mt-5 text-heading">{jobs("colour")}</h3>
            <p className="mt-2 max-w-xl text-xl">{t("colour")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
