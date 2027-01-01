import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { site } from "@/config/site";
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
  const [t, prompt, route, platforms] = await Promise.all([
    getTranslations("staff.ai"),
    getTranslations("staff.prompt"),
    listRoute(db, "READ_LABEL"),
    listPlatforms(db),
  ]);

  return (
    <div data-night-page>
      <div className="grid items-center gap-x-[4vw] gap-y-3 px-gutter pt-1 lg:grid-cols-[auto_minmax(0,1fr)]">
        <h1 className="text-title max-sm:text-[2.875rem]">{t("title")}</h1>
        <div className="text-[1.1875rem]">
          <p className="max-w-xl leading-normal text-ink-soft">{t("intro")}</p>
          <Link
            href={site.links.aiPrompt}
            className="mt-1 inline-flex min-h-touch items-center font-bold underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            {prompt("link")}
          </Link>
        </div>
      </div>
      <PhotoWay route={route} platforms={platforms} />
      <PlatformList platforms={platforms} />
    </div>
  );
}
