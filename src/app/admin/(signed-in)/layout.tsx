import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Main } from "@/components/layout/document";
import { site } from "@/config/site";
import { signOut } from "@/features/staff/actions";
import { requireStaff } from "@/features/staff/session";
import { StaffHeader } from "@/features/staff/staff-header";
import { staffLinkStyles } from "@/features/staff/staff-link-styles";
import { StaffMenu } from "@/features/staff/staff-menu";
import { can } from "@/lib/permissions";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const [t, common] = await Promise.all([
    getTranslations("staff.header"),
    getTranslations("common"),
  ]);
  // Only the places that this person may open.
  const links = [
    can(staff.role, "ai.manage") && { href: site.links.aiSettings, label: t("ai") },
    can(staff.role, "usage.manage") && { href: site.links.usage, label: t("usage") },
    can(staff.role, "team.manage") && { href: site.links.team, label: t("team") },
  ].filter((link) => link !== false);

  return (
    <>
      <StaffHeader>
        {links.length > 0 ? (
          <StaffMenu links={links} menu={t("menu")} close={common("close")} />
        ) : null}
        <form action={signOut}>
          <button type="submit" className={staffLinkStyles}>
            {t("signOut")}
          </button>
        </form>
      </StaffHeader>
      <Main>{children}</Main>
    </>
  );
}
