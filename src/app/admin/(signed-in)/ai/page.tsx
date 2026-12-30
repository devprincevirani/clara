import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { listPlatforms, listRoute } from "@/features/ai/repository";
import { ModelsInUse } from "@/features/ai/settings/models-in-use";
import { PlatformList } from "@/features/ai/settings/platform-list";
import { Screen } from "@/features/ai/settings/screen";
import { requireStaff } from "@/features/staff/session";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.ai");
  return { title: t("title") };
}

export default async function AiSettingsPage() {
  await requireStaff("ai.manage");
  const [t, route, platforms] = await Promise.all([
    getTranslations("staff.ai"),
    listRoute(db, "READ_LABEL"),
    listPlatforms(db),
  ]);

  return (
    <Screen title={t("title")} intro={t("intro")}>
      <ModelsInUse route={route} />
      <PlatformList platforms={platforms} />
    </Screen>
  );
}
