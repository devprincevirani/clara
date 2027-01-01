import type { StaffRole } from "@/generated/prisma/enums";
import type { Database, Transaction } from "@/lib/prisma-client";

export type Member = {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  createdAt: Date;
};

/** Everybody who can sign in, admins first. */
export function listTeam(db: Database): Promise<Member[]> {
  return db.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  });
}

/**
 * Runs one change of the team. Nobody can change themselves, and whoever makes
 * the change must still be an admin. So one admin always stays, also when two
 * admins remove each other at the same moment: the second one has to wait here,
 * and is no admin any more.
 */
async function change(
  db: Database,
  adminId: string,
  memberId: string,
  run: (tx: Transaction) => Promise<{ count: number }>,
) {
  if (adminId === memberId) return false;
  return db.$transaction(async (tx) => {
    const admins = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "User" WHERE "role" = 'ADMIN' ORDER BY "id" FOR UPDATE`;
    if (!admins.some(({ id }) => id === adminId)) return false;
    return (await run(tx)).count > 0;
  });
}

/** Counts at once, because every request asks for the role again. */
export function changeRole(
  db: Database,
  adminId: string,
  memberId: string,
  role: StaffRole,
) {
  return change(db, adminId, memberId, (tx) =>
    tx.user.updateMany({ where: { id: memberId }, data: { role } }),
  );
}

/**
 * Also signs the person out everywhere. The records that they checked stay
 * checked.
 */
export function removeMember(db: Database, adminId: string, memberId: string) {
  return change(db, adminId, memberId, (tx) =>
    tx.user.deleteMany({ where: { id: memberId } }),
  );
}
