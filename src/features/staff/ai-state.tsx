import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import type { PhotoReader } from "./overview";
import styles from "./start.module.css";
import type { Today } from "./usage/load";

type AiStateProps = {
  readers: PhotoReader[];
  /** Null for somebody who may not see the usage page. */
  today: Today | null;
};

/** Whether an AI model reads photos, and how many came today. Only for admins. */
export function AiState({ readers, today }: AiStateProps) {
  const t = useTranslations("staff.home.ai");
  const [main, ...backups] = readers;

  return (
    <section className={`night ${styles.ai}`}>
      <h2 className={styles.factTitle}>
        {main ? t("reads", { model: main.model }) : t("none")}
      </h2>
      <p className="mt-2 text-ink-soft">
        {main
          ? [
              t("platform", { platform: main.platform }),
              t("backups", { count: backups.length }),
              main.testFailed ? t("failed") : null,
            ]
              .filter(Boolean)
              .join(" ")
          : t("noneBody")}
      </p>
      {main && today ? (
        <p>
          <Link
            href={site.links.usage}
            className="inline-flex min-h-touch items-center font-bold underline decoration-2 underline-offset-[0.3em] hover:decoration-4"
          >
            {t(
              today.limit === 0 ? "photosOff" : today.isFull ? "photosFull" : "photos",
              { photos: today.photos, limit: today.limit },
            )}
          </Link>
        </p>
      ) : null}
      <Button
        asChild
        size={main ? "normal" : "large"}
        variant={main ? "secondary" : "primary"}
        className={main ? "mt-3 max-sm:w-full" : "mt-5 max-sm:w-full"}
      >
        <Link href={site.links.aiSettings}>{main ? t("open") : t("setUp")}</Link>
      </Button>
    </section>
  );
}
