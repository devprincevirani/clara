import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PlatformForm } from "@/features/ai/settings/platform-form";
import { SampleTable } from "@/features/ai/settings/sample-label";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.newPlatform");
  return { title: t("title") };
}

export default async function NewPlatformPage() {
  await requireStaff("ai.manage");
  const t = await getTranslations("staff.newPlatform");

  return (
    <StaffTexts of={["newPlatform", "steps", "key"]}>
      <div data-night-page>
        <PlatformForm
          title={
            <div className="grid items-end gap-x-[5vw] gap-y-2.5 px-gutter pb-[clamp(1.125rem,3.4vh,2.125rem)] pt-4 md:pt-1 lg:grid-cols-[auto_minmax(0,1fr)]">
              <h1 className="text-title max-sm:text-[2.875rem]">{t("title")}</h1>
              <p className="max-w-160 text-lg text-ink-soft sm:text-[1.1875rem]">
                {t("intro")}
              </p>
            </div>
          }
          table={<SampleTable />}
        />
      </div>
    </StaffTexts>
  );
}
