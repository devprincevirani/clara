import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { listPlatforms, listRoute } from "@/features/ai/repository";
import { PhotoWay } from "@/features/ai/settings/photo-way";
import { PlatformList } from "@/features/ai/settings/platform-list";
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
    <div data-night-page>
      <div className="grid items-center gap-x-[4vw] gap-y-3 px-gutter pt-1 lg:grid-cols-[auto_minmax(0,1fr)]">
        <h1 className="text-title max-sm:text-[2.875rem]">{t("title")}</h1>
        <p className="max-w-xl text-[1.1875rem] leading-normal text-ink-soft">
          {t("intro")}
        </p>
      </div>
      <PhotoWay route={route} platforms={platforms} />
      <PlatformList platforms={platforms} />
    </div>
  );
}
