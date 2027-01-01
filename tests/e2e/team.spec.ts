import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { saveStaff } from "@/features/staff/save-staff";
import { connectToTestDatabase } from "../db/test-database";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";
import { admin, reviewer } from "./staff-accounts";

/** Attempts are counted for each address, so every test gets its own. */
const ownAddress = () => {
  const part = () => randomInt(1, 255);
  return { "x-forwarded-for": `10.${part()}.${part()}.${part()}` };
};
test.use({ extraHTTPHeaders: async ({}, provide) => provide(ownAddress()) });

type Person = { email: string; password: string };

async function signIn(page: Page, { email, password }: Person) {
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email, password },
  });
  expect(response.ok()).toBe(true);
}

/** All tests share one database, so each one works with a person of its own. */
async function addPerson() {
  const id = randomUUID().slice(0, 8);
  const person = {
    name: `Person ${id}`,
    email: `${id}@clara.example`,
    password: "pretend password of a person",
    role: "REVIEWER" as const,
  };
  const db = connectToTestDatabase();
  await saveStaff(db, person);
  await db.$disconnect();
  return person;
}

const answer = (page: Page, button: string) =>
  page.getByRole("alertdialog").getByRole("button", { name: button }).click();

test("an admin changes a role and removes a person", async ({ page, browser }) => {
  const person = await addPerson();
  const context = await browser.newContext({ extraHTTPHeaders: ownAddress() });
  const theirs = await context.newPage();
  await signIn(theirs, person);

  await signIn(page, admin);
  await page.goto("/admin/team");
  const buttons = page.getByRole("group", { name: person.name });
  await expect(page.getByRole("listitem").filter({ hasText: admin.name })).toContainText("You");
  await expect(page.getByRole("group", { name: admin.name })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await buttons.getByRole("button", { name: "Make admin" }).click();
  await expectAccessible(page);
  await answer(page, "Make admin");
  await expect(page.getByRole("status")).toHaveText(`${person.name} is an admin now.`);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  // The other person has the new right at once, without a new login.
  await theirs.goto("/admin/team");
  await expect(theirs).toHaveURL(/\/admin\/team$/);

  await buttons.getByRole("button", { name: "Remove" }).click();
  await answer(page, "Remove");
  await expect(page.getByRole("status")).toHaveText(`${person.name} is removed and signed out.`);
  await expect(page.getByRole("heading", { name: person.name })).toHaveCount(0);
  await expectAccessible(page);

  // Their page is still open, but they can do nothing with it any more.
  await theirs.getByRole("group", { name: reviewer.name }).getByRole("button", { name: "Remove" }).click();
  await answer(theirs, "Remove");
  await expect(theirs).toHaveURL(/\/admin\/login$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: reviewer.name })).toBeVisible();
  await context.close();
});

test("a reviewer cannot open the team and the usage", async ({ page }) => {
  await signIn(page, reviewer);
  for (const path of ["/admin/team", "/admin/usage"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin$/);
  }
  const source = await (await page.request.get("/admin")).text();
  expect(source).not.toContain("/admin/team");
  expect(source).not.toContain("/admin/usage");
  const places = page.getByRole("navigation", { name: "Menu" }).getByRole("link");
  await expect(places).toHaveText([/^Records$/, /^Words/]);
});

test("an admin finds every page from the menu", async ({ page }) => {
  await signIn(page, admin);
  await page.goto("/admin");
  const menu = page.getByRole("navigation", { name: "Menu" });
  for (const [name, heading] of [
    ["Usage", "Usage"],
    ["Team", "Team"],
    ["AI", "AI settings"],
  ] as const) {
    const place = menu.getByRole("link", { name, exact: true });
    await place.click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(place).toHaveAttribute("aria-current", "page");
  }
});

test("the usage page can be read with the keyboard", async ({ page }) => {
  await signIn(page, admin);
  await page.goto("/admin/usage");
  await expect(page.getByText(/^\d+ of \d+/).first()).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  const day = page.getByRole("slider", { name: "Choose a day" });
  // Another test may just have sent the first photo.
  if ((await day.count()) > 0) {
    await expect(day).toHaveAttribute("aria-valuetext", /^Today, /);
    await expect(async () => {
      await day.press("ArrowLeft");
      await expect(day).not.toHaveAttribute("aria-valuetext", /^Today, /, { timeout: 500 });
    }).toPass();
  }
});

test("no page shows or sends an email address", async ({ page }) => {
  await signIn(page, admin);
  const address = /[\w.+-]+@[\w-]+\.[a-z]{2,}|mailto:/i;
  const shopper = ["/", "/about", "/privacy", "/terms", "/scan/check", "/scan/result", "/no-such-page"];
  for (const path of [...shopper, "/admin", "/admin/team"]) {
    const source = await (await page.request.get(path)).text();
    expect(source, path).toContain("Clara");
    expect(source, path).not.toMatch(address);
  }
  await page.goto("/admin/team");
  await expect(page.getByRole("heading", { name: reviewer.name })).toBeVisible();
  await page.getByRole("button", { name: "Account" }).click();
  await expect(page.getByRole("dialog", { name: "Account" })).toContainText(admin.name);
  expect(await page.content()).not.toMatch(address);
});
