import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { site } from "@/config/site";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";
import { Join } from "@/features/staff/team/join";
import { MemberList } from "@/features/staff/team/member-list";
import { listTeam } from "@/features/staff/team/repository";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.team");
  return { title: t("title") };
}

/** Who can sign in, and what they may do. */
export default async function TeamPage() {
  const { id } = await requireStaff("team.manage");
  const [t, members] = await Promise.all([getTranslations("staff.team"), listTeam(db)]);

  return (
    <StaffTexts of={["team", "cancel"]}>
      <div className="grid items-center gap-x-[4vw] gap-y-2 px-gutter pb-5 pt-6 lg:grid-cols-[auto_minmax(0,1fr)]">
        <h1 className="text-title max-sm:text-[2.875rem]">{t("title")}</h1>
        <p className="max-w-xl text-[1.1875rem] leading-normal text-ink-soft">
          {t("intro", {
            count: members.length,
            admins: members.filter(({ role }) => role === "ADMIN").length,
          })}
        </p>
      </div>
      <Join
        isOpen={Boolean(env.SIGN_UP_CODE)}
        address={new URL(site.links.staffSignUp, env.APP_URL).href}
      />
      <MemberList members={members} me={id} />
    </StaffTexts>
  );
}
