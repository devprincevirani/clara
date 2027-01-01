import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { Button } from "@/components/ui/button";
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

  // With a platform but no model, the next step stands in the picture below.
  const choosesModel = platforms.length > 0 && route.length === 0;

  return (
    <div data-night-page>
      <div className="px-gutter pt-5 lg:pt-7">
        <h1 className="text-title max-sm:text-[2.625rem]">{t("title")}</h1>
        <p className="mt-2.5 max-w-3xl text-lg leading-snug text-ink-soft">{t("intro")}</p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <Button
            asChild
            size="large"
            variant={choosesModel ? "secondary" : "primary"}
            className="max-sm:px-5 max-sm:text-body"
          >
            <Link href={site.links.aiNew}>{t("platforms.add")}</Link>
          </Button>
          <Button asChild size="large" variant="secondary" className="max-sm:px-5 max-sm:text-body">
            <Link href={site.links.aiPrompt}>{prompt("link")}</Link>
          </Button>
        </div>
      </div>
      <PhotoWay route={route} platforms={platforms} />
      <PlatformList platforms={platforms} />
    </div>
  );
}
