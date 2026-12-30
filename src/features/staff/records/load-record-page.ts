import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { loadRecord } from "@/features/ingredients/records/repository";
import { requireStaff } from "@/features/staff/session";
import { db } from "@/lib/db";

/** The record of a page, for its title and its content. Asks for the right first. */
export const loadRecordPage = cache(async (slug: string) => {
  const staff = await requireStaff("records.edit");
  const record = await loadRecord(db, slug);
  return { staff, record: record ?? notFound() };
});
