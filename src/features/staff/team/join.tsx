import { useTranslations } from "next-intl";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { Photo } from "@/features/pictures/photo";
import styles from "./team.module.css";

/** How new people join. The code itself is never on the page. */
export function Join({ isOpen }: { isOpen: boolean }) {
  const t = useTranslations("staff.team.join");

  return (
    <section className={`night ${styles.join}`}>
      <div className={styles.photo}>
        <Photo name="flour" crop="full" sizes="(min-width: 52rem) 45vw, 100vw" />
      </div>
      <div className={styles.words}>
        <h2>{t("title")}</h2>
        {isOpen ? (
          <>
            <p>{t("body")}</p>
            <p>{t("code")}</p>
            <Button asChild size="large" className="mt-7 max-sm:w-full">
              <Link href={site.links.staffSignUp}>{t("open")}</Link>
            </Button>
          </>
        ) : (
          <p>{t("closed")}</p>
        )}
      </div>
    </section>
  );
}
