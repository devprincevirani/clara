import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import styles from "./form.module.css";

/** Opens beside the form, so that nothing typed is lost. */
export function OutLink({ href, children }: { href: string; children: ReactNode }) {
  const t = useTranslations("staff.recordForm");
  return (
    <a href={href} target="_blank" rel="noreferrer" className={styles.out}>
      {children}
      <ArrowUpRight aria-hidden strokeWidth={2.6} />
      <span className="sr-only"> ({t("newTab")})</span>
    </a>
  );
}
