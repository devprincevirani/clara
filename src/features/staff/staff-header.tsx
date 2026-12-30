import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { site } from "@/config/site";

type StaffHeaderProps = {
  /** "night": on the login pages a dark photo lies under a part of it. */
  className?: string;
  /** The links. */
  children?: ReactNode;
};

/** The bar at the top of the staff screens. It lies above the page. */
export function StaffHeader({ className, children }: StaffHeaderProps) {
  const t = useTranslations("staff.header");

  return (
    <header className={className ?? "relative z-10"}>
      <Container className="flex min-h-16 flex-wrap items-center justify-between gap-x-4">
        <Link
          href={site.links.staff}
          className="inline-flex min-h-touch items-center text-[1.4375rem] font-extrabold tracking-tight min-[23.75rem]:text-[1.75rem]"
        >
          {t("name")}
        </Link>
        {children ? (
          <div className="flex items-center gap-x-3.5 text-base font-semibold min-[23.75rem]:gap-x-5.5 min-[23.75rem]:text-[1.0625rem]">
            {children}
          </div>
        ) : null}
      </Container>
    </header>
  );
}
