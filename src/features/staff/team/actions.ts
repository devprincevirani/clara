"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireStaff } from "@/features/staff/session";
import { StaffRole } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import * as repository from "./repository";

/** False when nothing was changed. The page gets the newest list either way. */
export async function changeRole(memberId: string, role: StaffRole) {
  const { id } = await requireStaff("team.manage");
  const done = await repository.changeRole(
    db,
    id,
    z.uuid().parse(memberId),
    z.enum(StaffRole).parse(role),
  );
  refresh();
  return done;
}

export async function removeMember(memberId: string) {
  const { id } = await requireStaff("team.manage");
  const done = await repository.removeMember(db, id, z.uuid().parse(memberId));
  refresh();
  return done;
}
