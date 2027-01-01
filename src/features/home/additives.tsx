import { useTranslations } from "next-intl";
import { Container } from "@/components/layout/container";
import { Compare } from "@/features/pictures/compare";
import { Photo } from "@/features/pictures/photo";
import { ColourClip } from "./colour-clip";
import styles from "./home.module.css";

/** Three jobs of additives that a photo can show. On a phone one row to swipe. */
export function Additives() {
  const t = useTranslations("home.additives");
  const jobs = useTranslations("additiveClasses");
  const compare = useTranslations("pictures.compare");
  const shown = [
    {
      job: "emulsifier",
      picture: <Compare className="size-full" />,
      text: compare("text"),
    },
    {
      job: "raising-agent",
      picture: <Photo name="bread" crop="full" sizes="(min-width: 64rem) 55vw, 80vw" />,
      text: t("raising"),
    },
    { job: "colour", picture: <ColourClip />, text: t("colour") },
  ] as const;

  return (
    <section className="day py-10 lg:py-32">
      <Container className="mb-6 lg:mb-16">
        <h2 className="text-title">{t("title")}</h2>
        <p className="mt-3 max-w-xl text-lg text-ink-soft lg:mt-4 lg:text-xl">{t("intro")}</p>
      </Container>
      <ul className={styles.jobs}>
        {shown.map(({ job, picture, text }) => (
          <li key={job}>
            <div className={styles.picture}>{picture}</div>
            <div className={styles.jobText}>
              <h3 className="text-heading">{jobs(job)}</h3>
              <p className="max-w-2xl lg:text-xl">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
