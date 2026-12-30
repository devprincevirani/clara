import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/layout/page-intro";
import { site } from "@/config/site";
import { requireStaff } from "@/features/staff/session";
import { can } from "@/lib/permissions";

/** Opens the first screen that this person may use. */
export default async function StaffHomePage() {
  const staff = await requireStaff();
  if (can(staff.role, "ai.manage")) redirect(site.links.aiSettings);

  const t = await getTranslations("staff.home");
  return <PageIntro title={t("title", { name: staff.name })} body={t("empty")} />;
}
