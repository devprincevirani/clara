import { useTranslations } from "next-intl";
import Link from "next/link";
import { site } from "@/config/site";
import { Photo } from "@/features/pictures/photo";
import { SummaryFold } from "@/features/staff/summary-fold";
import { CopyAddress } from "./copy-address";
import styles from "./team.module.css";

type JoinProps = {
  isOpen: boolean;
  /** The whole address of the sign-up page, for a message to somebody. */
  address: string;
};

/** How new people join. The code itself is never on the page. */
export function Join({ isOpen, address }: JoinProps) {
  const t = useTranslations("staff.team.join");

  return (
    <section className={`night ${styles.join}`}>
      <Photo name="flour" crop="full" eager />
      <div>
        <h2>{t("title")}</h2>
        <p className="mt-3">{isOpen ? t("body") : t("closed")}</p>
      </div>
      {isOpen ? (
        <div>
          <p className={styles.address}>
            <span className="sr-only">{t("address")}: </span>
            {address}
          </p>
          <div className={styles.send}>
            <CopyAddress address={address} />
            <Link
              href={site.links.staffSignUp}
              className="inline-flex min-h-touch items-center font-bold underline underline-offset-4"
            >
              {t("open")}
            </Link>
          </div>
          <SummaryFold
            heading="h3"
            title={t("codeTitle")}
            now={t("codeNow")}
            className={styles.code}
          >
            <p>{t("code")}</p>
          </SummaryFold>
        </div>
      ) : null}
    </section>
  );
}
