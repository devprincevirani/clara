import { getLocale, getTranslations } from "next-intl/server";
import type { CSSProperties } from "react";
import { ingredientPhotos } from "@/config/pictures";
import type { IngredientDetails } from "@/features/ingredients/result";
import { AiState } from "@/features/staff/ai-state";
import { NextRecord } from "@/features/staff/next-record";
import {
  loadOverview,
  loadPhotoReaders,
  loadSearchNames,
  type SearchNames,
} from "@/features/staff/overview";
import { TileBack, TileFront } from "@/features/staff/record-tile";
import { RecordWall, type WallTile } from "@/features/staff/record-wall";
import { requireStaff } from "@/features/staff/session";
import { StaffTexts } from "@/features/staff/staff-texts";
import styles from "@/features/staff/start.module.css";
import { UnknownWords } from "@/features/staff/unknown-words";
import { loadToday } from "@/features/staff/usage/load";
import { spread } from "@/features/staff/wall-layout";
import { db } from "@/lib/db";
import { can } from "@/lib/permissions";

/** More records than this do not fit beside the numbers. */
const longWall = 24;

function toTile(record: IngredientDetails, search: SearchNames | undefined): WallTile {
  return {
    slug: record.slug,
    name: record.displayName,
    names: search?.names ?? [],
    insNumber: record.insNumber,
    kinds: [
      "all",
      record.kind === "ADDITIVE" ? "additive" : "food",
      ...(record.allergens.length > 0 ? (["allergen"] as const) : []),
      ...(record.status === "VERIFIED" ? [] : (["unchecked"] as const)),
    ],
    front: <TileFront record={record} />,
    back: <TileBack record={record} />,
  };
}

/** The start page: how far the work is, and what comes next. */
export default async function StaffHomePage() {
  const staff = await requireStaff();
  const [t, overview, searchNames, readers, today] = await Promise.all([
    getTranslations("staff.home"),
    loadOverview(db, await getLocale()),
    loadSearchNames(db),
    // Nothing about AI is loaded for somebody who may not manage it.
    can(staff.role, "ai.manage") ? loadPhotoReaders(db) : null,
    can(staff.role, "usage.manage") ? loadToday(db) : null,
  ]);
  const { total, checked, records, next, unknown } = overview;
  const hasPhoto = ({ slug }: IngredientDetails) => slug in ingredientPhotos;
  const long = records.length > longWall;

  return (
    <div className={styles.start} data-long={long}>
      <section className={styles.checked}>
        <h1 className="text-[1.875rem] leading-tight">
          {t("title", { name: staff.name })}
        </h1>
        <p style={{ "--letters": `${checked} of ${total}`.length } as CSSProperties}>
          {t.rich("checked", {
            checked,
            total,
            big: (chunks) => <span className={styles.big}>{chunks}</span>,
            by: (chunks) => <span className={styles.by}>{chunks}</span>,
          })}
        </p>
      </section>
      {total > 0 ? <NextRecord record={next} /> : null}
      <UnknownWords {...unknown} isMain={!next} />
      {readers ? <AiState readers={readers} today={today} /> : null}
      <StaffTexts of={["wall"]}>
        <RecordWall
          tiles={spread(
            records.filter(hasPhoto),
            records.filter((record) => !hasPhoto(record)),
          ).map((record) => toTile(record, searchNames.get(record.slug)))}
          long={long}
        />
      </StaffTexts>
    </div>
  );
}
