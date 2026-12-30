import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { site } from "@/config/site";
import { PlatformForm } from "@/features/ai/settings/platform-form";
import { Screen } from "@/features/ai/settings/screen";
import { requireStaff } from "@/features/staff/session";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.newPlatform");
  return { title: t("title") };
}

export default async function NewPlatformPage() {
  await requireStaff("ai.manage");
  const t = await getTranslations("staff");

  return (
    <Screen
      title={t("newPlatform.title")}
      intro={t("newPlatform.intro")}
      back={{ href: site.links.aiSettings, label: t("ai.title") }}
    >
      <PlatformForm />
    </Screen>
  );
}
