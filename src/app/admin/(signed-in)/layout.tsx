import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { Main } from "@/components/layout/document";
import { site } from "@/config/site";
import { Account } from "@/features/staff/account";
import { countUnknownWords } from "@/features/staff/overview";
import { requireStaff } from "@/features/staff/session";
import { StaffBar } from "@/features/staff/staff-bar";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

export default async function SignedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const [t, waiting] = await Promise.all([
    getTranslations("staff.header"),
    countUnknownWords(db),
  ]);
  // Only the places that this person may open. The browser gets no others.
  const places = [
    {
      href: site.links.staff,
      label: t("records"),
      inside: site.links.record(""),
      back: t("backToRecords"),
    },
    {
      href: site.links.unknownWords,
      label: t("words"),
      back: t("backToWords"),
      waiting: { count: waiting, text: t("waiting", { count: waiting }) },
    },
    can(staff.role, "ai.manage") && {
      href: site.links.aiSettings,
      label: t("ai"),
      back: t("backToAi"),
    },
    can(staff.role, "usage.manage") && { href: site.links.usage, label: t("usage") },
    can(staff.role, "team.manage") && { href: site.links.team, label: t("team") },
  ].filter((place) => place !== false);

  return (
    <>
      <StaffBar
        places={places}
        account={<Account name={staff.name} role={staff.role} />}
      />
      <Main>{children}</Main>
    </>
  );
}
