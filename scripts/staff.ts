/**
 * npm run staff
 * Adds a staff member, or gives an existing one a new password and role.
 */
import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { saveStaff } from "@/features/staff/save-staff";
import { staffInput } from "@/features/staff/staff-input";
import { StaffRole } from "@/generated/prisma/enums";
import { createPrismaClient } from "@/lib/prisma-client";

if (existsSync(".env")) process.loadEnvFile(".env");

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output, terminal: true });

async function ask(question: string) {
  return (await terminal.question(question)).trim();
}

/** Nothing appears on screen while the person types. */
async function askHidden(question: string) {
  process.stdout.write(question);
  hidden = true;
  const answer = await terminal.question("");
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

/** Asks until the answer is valid. */
async function askUntilValid<Name extends keyof typeof staffInput.shape>(
  name: Name,
  read: () => Promise<string>,
) {
  for (;;) {
    const answer = staffInput.shape[name].safeParse(await read());
    if (answer.success) return answer.data;
    console.log(answer.error.issues[0]?.message);
  }
}

const db = createPrismaClient(process.env.DATABASE_URL ?? "");
try {
  console.log("Add a staff member. For an existing email, this sets a new password.");
  const email = await askUntilValid("email", () => ask("Email: "));
  const name = await askUntilValid("name", () => ask("Name: "));
  const role = await askUntilValid("role", async () => {
    const answer = await ask("Role, admin or reviewer (Enter = admin): ");
    return answer ? answer.toUpperCase() : StaffRole.ADMIN;
  });
  const password = await askUntilValid("password", () =>
    askHidden("Password (at least 12 characters, not shown): "),
  );
  if ((await askHidden("The same password again: ")) !== password) {
    throw new Error("The two passwords are different. Nothing was saved.");
  }
  await saveStaff(db, staffInput.parse({ email, name, role, password }));
  console.log(`Saved. ${name} can sign in now.`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  terminal.close();
  await db.$disconnect();
}
