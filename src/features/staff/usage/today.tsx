import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Photo } from "@/features/pictures/photo";
import { bigTags } from "./big-tags";
import type { Today as TodayNumbers } from "./load";
import styles from "./usage.module.css";

/** The part of the page with the limits. */
export const limitsId = "limits";

/** The most important number: how many photos of today are used up. */
export function Today({ photos, limit, isFull }: TodayNumbers) {
  const t = useTranslations("staff.usage");
  const isOff = limit === 0;

  return (
    <section className={`night ${styles.today}`}>
      <Photo name="soy" crop="full" eager />
      <div className={styles.number}>
        <h1 className="text-[1.875rem] leading-tight">{t("title")}</h1>
        <p>
          {isOff
            ? t.rich("off", bigTags)
            : t.rich("today", { ...bigTags, photos, limit })}
        </p>
      </div>
      <div className={styles.beside}>
        <p>
          {isOff
            ? t("offBody", { count: photos })
            : isFull || photos >= limit
              ? t("full")
              : t("left", { count: limit - photos })}
        </p>
        <Button asChild variant="secondary" className="max-sm:w-full">
          <a href={`#${limitsId}`}>{t("change")}</a>
        </Button>
      </div>
    </section>
  );
}
