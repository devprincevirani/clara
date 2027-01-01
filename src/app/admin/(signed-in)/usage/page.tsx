import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";
import { Chart } from "@/features/staff/usage/chart";
import { Costs } from "@/features/staff/usage/costs";
import { DaysTable } from "@/features/staff/usage/days-table";
import { LimitsForm } from "@/features/staff/usage/limits-form";
import { loadUsagePage } from "@/features/staff/usage/load";
import { limitsId, Today } from "@/features/staff/usage/today";
import styles from "@/features/staff/usage/usage.module.css";
import { db } from "@/lib/db";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("staff.usage");
  return { title: t("title") };
}

/** How many photos shoppers send, what it costs, and the limits. */
export default async function UsagePage() {
  await requireStaff("usage.manage");
  const [t, usage] = await Promise.all([
    getTranslations("staff.usage"),
    loadUsagePage(db),
  ]);
  const { days, models, today, limits, total } = usage;

  return (
    <StaffTexts of={["usage"]}>
      <div data-night-page>
        <Today {...today} />
        <section className={`day ${styles.days}`}>
          {total.photos > 0 ? (
            <>
              <h2>{t("chart.title", { days: days.length })}</h2>
              <p className="mb-8 mt-3 text-lg text-ink-soft">
                {t("chart.sum", {
                  photos: total.photos,
                  most: Math.max(...days.map(({ photos }) => photos)),
                })}
              </p>
              <Chart days={days} limit={limits.photosPerDay} />
              <DaysTable days={days} />
            </>
          ) : (
            <>
              <h2>{t("chart.none", { days: days.length })}</h2>
              <p className="mt-3 text-lg text-ink-soft">{t("chart.noneBody")}</p>
            </>
          )}
        </section>
        <section id={limitsId} className={`night ${styles.limits}`}>
          <div>
            <h2>{t("limits.title")}</h2>
            <p className="mt-3 max-w-md text-lg text-ink-soft">{t("limits.body")}</p>
          </div>
          <LimitsForm now={limits} costPerPhoto={total.costPerPhoto} days={days.length} />
        </section>
        <Costs models={models} total={total} days={days.length} />
      </div>
    </StaffTexts>
  );
}
