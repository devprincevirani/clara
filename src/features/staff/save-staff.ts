import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { isUniqueError } from "@/lib/prisma-errors";
import type { Database } from "@/lib/prisma-client";
import type { StaffInput } from "./staff-input";

const providerId = "credential";

/** Adds a new staff member. Returns false when the email is already in use. */
export async function addStaff(db: Database, input: StaffInput) {
  const { name, email, role } = input;
  const id = randomUUID();
  const password = await hashPassword(input.password);
  try {
    await db.user.create({
      data: {
        id,
        name,
        email,
        role,
        emailVerified: true,
        accounts: { create: { providerId, accountId: id, password } },
      },
    });
    return true;
  } catch (error) {
    if (isUniqueError(error)) return false;
    throw error;
  }
}

/**
 * Adds a staff member, or gives an existing one a new password and role.
 * It also signs them out everywhere, so an old login stops working.
 */
export async function saveStaff(db: Database, input: StaffInput) {
  const { name, email, role } = input;
  const password = await hashPassword(input.password);

  await db.$transaction(async (tx) => {
    const user = await tx.user.upsert({
      where: { email },
      create: { name, email, role, emailVerified: true },
      update: { name, role },
    });
    await tx.account.upsert({
      where: { providerId_accountId: { providerId, accountId: user.id } },
      create: { providerId, accountId: user.id, userId: user.id, password },
      update: { password },
    });
    await tx.session.deleteMany({ where: { userId: user.id } });
  });
}
