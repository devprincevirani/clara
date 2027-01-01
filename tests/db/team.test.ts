import { afterAll, beforeEach, expect, it } from "vitest";
import { changeRole, listTeam, removeMember } from "@/features/staff/team/repository";
import type { StaffRole } from "@/generated/prisma/enums";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
beforeEach(() => db.user.deleteMany());
afterAll(() => db.$disconnect());

const add = (name: string, role: StaffRole) =>
  db.user.create({ data: { name, role, email: `${name.toLowerCase()}@clara.example` } });

it("shows everybody, admins first", async () => {
  await add("Anna", "REVIEWER");
  await add("Zoe", "ADMIN");
  expect((await listTeam(db)).map(({ name }) => name)).toEqual(["Zoe", "Anna"]);
});

it("changes a role and removes a person with their logins", async () => {
  const admin = await add("Admin", "ADMIN");
  const person = await add("Person", "REVIEWER");
  await db.session.create({
    data: { token: "t", userId: person.id, expiresAt: new Date(Date.now() + 60_000) },
  });

  expect(await changeRole(db, admin.id, person.id, "ADMIN")).toBe(true);
  expect(await db.user.findUnique({ where: { id: person.id } })).toMatchObject({
    role: "ADMIN",
  });
  expect(await removeMember(db, admin.id, person.id)).toBe(true);
  expect(await db.session.count()).toBe(0);
  expect((await listTeam(db)).map(({ name }) => name)).toEqual(["Admin"]);
});

it("does not let anybody change themselves", async () => {
  const admin = await add("Admin", "ADMIN");
  await add("Second", "ADMIN");
  expect(await changeRole(db, admin.id, admin.id, "REVIEWER")).toBe(false);
  expect(await removeMember(db, admin.id, admin.id)).toBe(false);
  expect(await db.user.count({ where: { role: "ADMIN" } })).toBe(2);
});

it("does nothing for a reviewer", async () => {
  const reviewer = await add("Reviewer", "REVIEWER");
  const admin = await add("Admin", "ADMIN");
  expect(await changeRole(db, reviewer.id, admin.id, "REVIEWER")).toBe(false);
  expect(await removeMember(db, reviewer.id, admin.id)).toBe(false);
  expect(await db.user.count()).toBe(2);
});

it("keeps one admin when two remove each other at the same moment", async () => {
  for (let round = 0; round < 5; round++) {
    await db.user.deleteMany();
    const [a, b] = [await add("A", "ADMIN"), await add("B", "ADMIN")];
    const done = await Promise.all([
      removeMember(db, a.id, b.id),
      changeRole(db, b.id, a.id, "REVIEWER"),
    ]);
    expect(done.filter(Boolean)).toHaveLength(1);
    expect(await db.user.count({ where: { role: "ADMIN" } })).toBe(1);
  }
});
