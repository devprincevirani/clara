"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState, type CSSProperties, type MouseEvent } from "react";
import { scaleFor } from "@/features/ai/settings/scale";
import type { Usage } from "@/features/ai/usage";
import styles from "./chart.module.css";
import { dollars } from "./money";

type Day = Usage["days"][number];

/** A day is only a date. It must not move when the time zone changes. */
const dateOf = ({ day }: Day) => new Date(`${day}T00:00:00Z`);
const zone = { timeZone: "UTC" } as const;

/** A date below every seventh day, and "Today" at the end. */
const everyDays = 7;

type ChartProps = {
  /** The oldest first. The last one is today. */
  days: Day[];
  /** The limit of today. It may have been another one on an older day. */
  limit: number;
};

/**
 * One bar for each day. The numbers of one day stand above it: point at a day,
 * touch it, or use the arrow keys. A slider lies over the bars for that.
 */
export function Chart({ days, limit }: ChartProps) {
  const t = useTranslations("staff.usage.chart");
  const format = useFormatter();
  const last = days.length - 1;
  const [at, setAt] = useState(last);

  const scale = scaleFor(days.map(({ photos }) => photos), 1);
  const share = (photos: number) => `${(photos / scale.max) * 100}%`;
  const showsLimit = limit > 0 && limit <= scale.max;

  const chosen = days[at]!;
  const date = `${at === last ? `${t("today")}, ` : ""}${format.dateTime(dateOf(chosen), { ...zone, dateStyle: "long" })}`;
  const cost =
    chosen.cost > 0
      ? t("cost", { cost: format.number(chosen.cost, dollars(chosen.cost)) })
      : null;

  /** The day below the mouse or the finger. Some phones only let you drag a slider. */
  function choose(event: MouseEvent<HTMLElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const place = Math.floor(((event.clientX - left) / width) * days.length);
    setAt(Math.min(last, Math.max(0, place)));
  }

  return (
    <div className={styles.chart} style={{ "--days": days.length } as CSSProperties}>
      <p className={styles.chosen}>
        <span>{t.rich("photos", { photos: chosen.photos, b: (chunks) => <b>{chunks}</b> })}</span>
        <span>
          {date}
          {cost ? `, ${cost}` : null}
        </span>
      </p>
      <div aria-hidden className={styles.scale}>
        {scale.ticks.map((tick) => (
          <span key={tick}>{format.number(tick)}</span>
        ))}
      </div>
      <div
        className={styles.plot}
        onClick={choose}
        // A finger that moves drags the slider itself, or scrolls the page.
        onPointerMove={(event) => event.pointerType === "mouse" && choose(event)}
      >
        {scale.ticks.map((tick) => (
          <i key={tick} aria-hidden className={styles.line} style={{ bottom: share(tick) }} />
        ))}
        <div aria-hidden className={styles.bars}>
          {days.map((day, place) => (
            <span key={day.day} data-chosen={place === at}>
              <i style={{ height: share(day.photos) }} />
            </span>
          ))}
        </div>
        {showsLimit ? (
          <i aria-hidden className={styles.limit} style={{ bottom: share(limit) }} />
        ) : null}
        <input
          type="range"
          min={0}
          max={last}
          value={at}
          aria-label={t("slider")}
          aria-valuetext={[date, t("photosPlain", { photos: chosen.photos }), cost]
            .filter(Boolean)
            .join(", ")}
          onChange={(event) => setAt(event.target.valueAsNumber)}
        />
      </div>
      <div aria-hidden className={styles.dates}>
        {days.map((day, place) =>
          place === last || (place % everyDays === 0 && last - place >= everyDays) ? (
            <span key={day.day} style={{ gridColumn: place + 1 }}>
              {place === last
                ? t("today")
                : format.dateTime(dateOf(day), { ...zone, month: "short", day: "numeric" })}
            </span>
          ) : null,
        )}
      </div>
      {limit > 0 ? (
        <p className={styles.key} data-line={showsLimit}>
          {t(showsLimit ? "limit" : "limitAbove", { limit })}
        </p>
      ) : null}
    </div>
  );
}
