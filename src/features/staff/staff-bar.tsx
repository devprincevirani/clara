import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { site } from "@/config/site";
import styles from "./staff-bar.module.css";
import { BackLink, PlaceLinks, type Place } from "./staff-places";

type StaffBarProps = {
  /** Only the places that this person may open. */
  places: Place[];
  account: ReactNode;
};

/** The same bar on every page after the login: the places, and the account. */
export function StaffBar({ places, account }: StaffBarProps) {
  const t = useTranslations("staff.header");

  return (
    <>
      <header className={styles.bar}>
        <Link href={site.links.staff} className={styles.name}>
          <Logo name={t("name")} />
        </Link>
        <PlaceLinks places={places} label={t("menu")} />
        <div className={styles.account}>{account}</div>
      </header>
      <BackLink places={places} />
    </>
  );
}
