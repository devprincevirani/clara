/**
 * npm run secrets
 * Adds the secrets that are missing in .env. It never changes or prints one.
 */
import { randomBytes, randomInt } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const randomKey = () => randomBytes(32).toString("base64");

/** Easy to read out and type: no letters or digits that look alike. */
function randomCode() {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const group = () =>
    Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join("");
  return [group(), group(), group(), group()].join("-");
}

const secrets = {
  AUTH_SECRET: {
    note: "Signs the staff login cookie. A new one signs everybody out.",
    make: randomKey,
  },
  ENCRYPTION_KEY: {
    note: "Locks the AI keys in the database. If you lose it, enter the AI keys again.",
    make: randomKey,
  },
  SIGN_UP_CODE: {
    note: "New staff need this code on /admin/sign-up. At least 12 characters. Empty closes sign-up.",
    make: randomCode,
  },
};

const current = parseEnv(readFileSync(".env", "utf8"));

for (const [name, { note, make }] of Object.entries(secrets)) {
  // An empty value is a choice too, for example to close sign-up.
  if (current[name] !== undefined) {
    console.log(`${name}: already there, not changed`);
    continue;
  }
  appendFileSync(".env", `\n# ${note}\n${name}="${make()}"\n`);
  console.log(`${name}: added to .env`);
}
