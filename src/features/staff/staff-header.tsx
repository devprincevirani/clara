import { useTranslations } from "next-intl";
import Link from "next/link";
import type { ReactNode } from "react";
import { Container } from "@/components/layout/container";
import { site } from "@/config/site";

/** The bar at the top of the staff screens. "children" are the links. */
export function StaffHeader({ children }: { children?: ReactNode }) {
  const t = useTranslations("staff.header");

  return (
    <header className="border-b border-line">
      <Container className="flex min-h-16 flex-wrap items-center gap-x-6">
        <Link
          href={site.links.staff}
          className="mr-auto inline-flex min-h-touch items-center text-xl font-bold tracking-tight text-action"
        >
          {t("name")}
        </Link>
        {children}
      </Container>
    </header>
  );
}
