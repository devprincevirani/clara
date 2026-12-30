import { verifyPassword } from "better-auth/crypto";
import { afterAll, beforeEach, expect, it } from "vitest";
import { limits } from "@/config/limits";
import { signUp } from "@/features/staff/sign-up";
import { staffInput } from "@/features/staff/staff-input";
import { connectToTestDatabase } from "./test-database";

const db = connectToTestDatabase();
beforeEach(async () => {
  await db.user.deleteMany();
  await db.attemptCount.deleteMany();
});
afterAll(() => db.$disconnect());

const code = "ABCD-EFGH-JKMN-PQRS";
const person = staffInput.parse({
  name: "New Person",
  email: "new@clara.example",
  password: "a long pretend password",
  role: "REVIEWER",
});
const { max, minutes } = limits.signUp;

it("makes an account with the right code and the chosen role", async () => {
  expect(await signUp(db, code, ` ${code} `, person)).toBe("saved");
  const user = await db.user.findFirstOrThrow({ include: { accounts: true } });
  expect(user).toMatchObject({ email: person.email, role: "REVIEWER" });
  expect(user.accounts[0]).toMatchObject({ providerId: "credential", accountId: user.id });
  const hash = user.accounts[0]!.password!;
  expect(await verifyPassword({ hash, password: person.password })).toBe(true);
});

it.each(["", "wrong", code.toLowerCase(), code.slice(0, -1), `${code}X`])(
  "makes no account with the code '%s'",
  async (typed) => {
    expect(await signUp(db, code, typed, person)).toBe("code");
    expect(await db.user.count()).toBe(0);
  },
);

it("does not change an account that exists", async () => {
  await signUp(db, code, code, person);
  const before = await db.account.findFirstOrThrow();
  const again = { ...person, password: "somebody else's password", role: "ADMIN" as const };
  expect(await signUp(db, code, code, again)).toBe("emailTaken");
  expect(await db.account.findFirstOrThrow()).toEqual(before);
  expect((await db.user.findFirstOrThrow()).role).toBe("REVIEWER");
});

it("stops guessing, also when all tries come at once", async () => {
  const results = await Promise.all(
    Array.from({ length: max + 5 }, () => signUp(db, code, "guess", person)),
  );
  expect(results.filter((result) => result === "code")).toHaveLength(max);
  // Now even the right code has to wait.
  expect(await signUp(db, code, code, person)).toBe("wait");

  await db.attemptCount.updateMany({
    data: { startedAt: new Date(Date.now() - (minutes + 1) * 60_000) },
  });
  expect(await signUp(db, code, code, person)).toBe("saved");
  expect(await db.attemptCount.count()).toBe(0);
});
