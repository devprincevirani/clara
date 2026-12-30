import { verifyPassword } from "better-auth/crypto";
import { afterAll, beforeEach, expect, it } from "vitest";
import { saveStaff } from "@/features/staff/save-staff";
import { staffInput } from "@/features/staff/staff-input";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
beforeEach(() => db.user.deleteMany());
afterAll(() => db.$disconnect());

const person = staffInput.parse({
  name: "Test Admin",
  email: " Admin@Example.com ",
  password: "a long pretend password",
  role: "ADMIN",
});

it("stores a hash and never the password", async () => {
  await saveStaff(db, person);
  const user = await db.user.findUniqueOrThrow({
    where: { email: "admin@example.com" },
    include: { accounts: true },
  });
  const hash = user.accounts[0]!.password!;
  expect(user.role).toBe("ADMIN");
  expect(hash).not.toContain(person.password);
  expect(await verifyPassword({ hash, password: person.password })).toBe(true);
});

it("gives an existing person a new password and signs them out", async () => {
  await saveStaff(db, person);
  const { id: userId } = await db.user.findFirstOrThrow();
  await db.session.create({
    data: { userId, token: "old", expiresAt: new Date(Date.now() + 1000) },
  });

  await saveStaff(db, { ...person, password: "another long password", role: "REVIEWER" });

  const user = await db.user.findFirstOrThrow({
    include: { accounts: true, sessions: true },
  });
  expect(await db.user.count()).toBe(1);
  expect(user).toMatchObject({ id: userId, role: "REVIEWER", sessions: [] });
  expect(user.accounts).toHaveLength(1);
  const hash = user.accounts[0]!.password!;
  expect(await verifyPassword({ hash, password: "another long password" })).toBe(true);
  expect(await verifyPassword({ hash, password: person.password })).toBe(false);
});

it("refuses a short password", () => {
  expect(staffInput.safeParse({ ...person, password: "short" }).success).toBe(false);
});
