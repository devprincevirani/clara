import { useTranslations } from "next-intl";
import type { AdditiveClass } from "@/config/additive-classes";
import { clips, ingredientPhotos } from "@/config/pictures";
import { factsOf } from "@/features/ingredients/facts";
import type { IngredientDetails } from "@/features/ingredients/result";
import { Compare } from "@/features/pictures/compare";
import { jobsWithDemo } from "@/features/pictures/main-job";
import { ColourClip } from "./colour-clip";
import styles from "./details.module.css";
import { Said } from "./said";

type JobProps = { job: AdditiveClass; record: IngredientDetails };

/** The glass over the bread needs the photo of the bread. */
export const canShow = (job: AdditiveClass, { slug }: IngredientDetails) =>
  job === "raising-agent"
    ? ingredientPhotos[slug]?.name === "bread"
    : jobsWithDemo.some((name) => name === job);

function Demo({ job, record }: JobProps) {
  const t = useTranslations("details");
  const pictures = useTranslations("pictures.compare");
  const photo = ingredientPhotos[record.slug]?.name;

  switch (job) {
    case "emulsifier":
      return (
        <>
          <Compare className={styles.demo} sizes="(min-width: 64rem) 36vw, 100vw" />
          <p>{pictures("text")}</p>
          <small>{t("photosJob")}</small>
        </>
      );
    case "raising-agent":
      return <p>{t("gas")}</p>;
    case "colour": {
      const clip = photo === "caramel" ? "caramel" : "colour";
      return (
        <>
          <ColourClip name={clip} />
          <p>{t("colour")}</p>
          <small>{t(clips[clip].tinted ? "clipTinted" : "clipJob")}</small>
        </>
      );
    }
    default:
      return null;
  }
}

/** What an additive does in food: to see and to try, or else in words. */
export function Job({ job, record }: JobProps) {
  const t = useTranslations("details");
  const jobs = useTranslations("additiveClasses");

  return (
    <section className={styles.job}>
      <h3>{t("whatItDoes", { job: jobs(job).toLowerCase() })}</h3>
      {canShow(job, record) ? (
        <Demo job={job} record={record} />
      ) : (
        factsOf(record, "WHY").map((fact) => <Said key={fact.text} fact={fact} />)
      )}
    </section>
  );
}
