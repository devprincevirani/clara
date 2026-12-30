import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Main } from "@/components/layout/document";
import { site } from "@/config/site";
import { signOut } from "@/features/staff/actions";
import { requireStaff } from "@/features/staff/session";
import { StaffHeader } from "@/features/staff/staff-header";
import { StaffLink } from "@/features/staff/staff-link";
import { staffLinkStyles } from "@/features/staff/staff-link-styles";
import { can } from "@/lib/permissions";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const t = await getTranslations("staff.header");

  return (
    <>
      <StaffHeader>
        {can(staff.role, "ai.manage") ? (
          <StaffLink href={site.links.aiSettings}>{t("ai")}</StaffLink>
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
