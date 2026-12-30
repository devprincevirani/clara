import { getTranslations } from "next-intl/server";
import Link from "next/link";
import type { ReactNode } from "react";
import { Main } from "@/components/layout/document";
import { site } from "@/config/site";
import { signOut } from "@/features/staff/actions";
import { requireStaff } from "@/features/staff/session";
import { StaffHeader } from "@/features/staff/staff-header";
import { can } from "@/lib/permissions";

const linkStyles =
  "inline-flex min-h-touch items-center font-semibold hover:text-action hover:underline underline-offset-4";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const t = await getTranslations("staff.header");

  return (
    <>
      <StaffHeader>
        {can(staff.role, "ai.manage") ? (
          <Link href={site.links.aiSettings} className={linkStyles}>
            {t("ai")}
          </Link>
        ) : null}
        <form action={signOut}>
          <button type="submit" className={linkStyles}>
            {t("signOut")}
          </button>
        </form>
      </StaffHeader>
      <Main>{children}</Main>
    </>
  );
}
