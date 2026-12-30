"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { site } from "@/config/site";
import { requireStaff } from "@/features/staff/session";
import { db } from "@/lib/db";
import type { RecordErrors, RecordForm } from "./form";
import { readRecordForm } from "./form-input";
import * as repository from "./repository";
import type { Taken } from "./taken";
import * as unknown from "./unknown";

// Every action asks for the right again: anybody can send a request to it.
const requireEditor = () => requireStaff("records.edit");

const slug = z.string().max(200).regex(/^[a-z0-9-]+$/);
const id = z.uuid();
const version = z.iso.datetime();

/** The person has compared this version of the record with its sources. */
export async function checkRecord(recordSlug: string, readVersion: string) {
  const staff = await requireEditor();
  const answer = await repository.checkRecord(db, {
    slug: slug.parse(recordSlug),
    version: version.parse(readVersion),
    staffId: staff.id,
  });
  // The screen shows what the record says now.
  if (answer !== "checked") refresh();
  return answer;
}

export async function uncheckRecord(recordSlug: string) {
  await requireEditor();
  await repository.uncheckRecord(db, slug.parse(recordSlug));
  refresh();
}

export type SaveState =
  | { status: "saved"; slug: string; changed: boolean }
  | { status: "wrong"; errors: RecordErrors }
  | { status: "changed" }
  | { status: "missing" }
  | Taken;

/** Without "opened" it is a new record. */
export async function saveRecord(
  form: RecordForm,
  opened: { slug: string; version: string } | null,
): Promise<SaveState> {
  await requireEditor();
  const current = opened ? await repository.loadRecord(db, slug.parse(opened.slug)) : null;
  if (opened && !current) return { status: "missing" };

  const read = readRecordForm(form, current);
  if ("errors" in read) return { status: "wrong", errors: read.errors };
  return repository.saveRecord(
    db,
    read.record,
    opened ? version.parse(opened.version) : null,
  );
}

export async function removeRecord(recordSlug: string) {
  await requireStaff("records.remove");
  await repository.removeRecord(db, slug.parse(recordSlug));
  redirect(site.links.staff);
}

/** The word is another name for this record. */
export async function addName(recordSlug: string, wordId: string) {
  await requireEditor();
  const answer = await unknown.addName(db, {
    slug: slug.parse(recordSlug),
    wordId: id.parse(wordId),
  });
  refresh();
  return answer;
}

export async function removeName(recordSlug: string, wordId: string) {
  await requireEditor();
  await unknown.removeName(db, { slug: slug.parse(recordSlug), wordId: id.parse(wordId) });
  refresh();
}

/** The word is not an ingredient. */
export async function ignoreWord(wordId: string) {
  await requireEditor();
  const isDone = await unknown.ignoreWord(db, id.parse(wordId));
  refresh();
  return isDone;
}

export async function restoreWord(wordId: string) {
  await requireEditor();
  await unknown.restoreWord(db, id.parse(wordId));
  refresh();
}
