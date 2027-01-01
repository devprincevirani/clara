import { useFormatter, useTranslations } from "next-intl";
import type { Usage } from "@/features/ai/usage";
import { dollars } from "./money";

/** The numbers of the chart as a table, for people who cannot see the bars. */
export function DaysTable({ days }: Pick<Usage, "days">) {
  const t = useTranslations("staff.usage.chart");
  const format = useFormatter();

  return (
    <div className="sr-only">
      <table>
        <caption>{t("title", { days: days.length })}</caption>
        <thead>
          <tr>
            <th scope="col">{t("day")}</th>
            <th scope="col">{t("photosHead")}</th>
            <th scope="col">{t("costHead")}</th>
          </tr>
        </thead>
        <tbody>
          {days.map(({ day, photos, cost }) => (
            <tr key={day}>
              <th scope="row">
                {format.dateTime(new Date(`${day}T00:00:00Z`), {
                  timeZone: "UTC",
                  dateStyle: "long",
                })}
              </th>
              <td>{format.number(photos)}</td>
              <td>{format.number(cost, dollars(cost))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
