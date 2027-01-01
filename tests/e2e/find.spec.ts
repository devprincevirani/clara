import { randomInt } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { connectToTestDatabase } from "../db/test-database";
import { pretendRoot, rootSays } from "../pretend-sources";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
  ingredient,
  section,
  showList,
} from "./helpers";
import { reviewer } from "./staff-accounts";

/** Searches are counted for each address, so every test gets its own. */
test.use({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});

const db = connectToTestDatabase();

/** All tests share one database, so each one looks up its own name. */
const newName = (start = pretendRoot) =>
  `${start} ${Array.from({ length: 9 }, () => String.fromCharCode(97 + randomInt(26))).join("")}`;

const mark = "Found by AI, not checked yet";

async function open(page: Page, name: string) {
  await ingredient(page, name).getByRole("button").first().click();
  const details = page.getByRole("dialog");
  await expect(details).toBeVisible();
  return details;
}

test("an unknown ingredient is looked up, and the page fills in by itself", async ({ page }) => {
  // The name itself says milk, and no search may hide that.
  const name = newName(`${pretendRoot} with milk`);
  await explain(page, `Sugar, ${name}`);
  const tile = ingredient(page, name);
  await expect(page.getByText("Clara is looking up 1 ingredient in official sources.")).toBeAttached();
  await expect(section(page, "Allergens")).toContainText(`Found in ${name}`);

  const details = await open(page, name);
  await expect(details).toContainText("We are looking it up");
  await expectNoSidewaysScroll(page);

  // Nobody touches the page now.
  await expect(details).toContainText("The dried root of a river plant.", { timeout: 20_000 });
  await expect(details).toContainText(mark);
  await expect(details).toContainText("Children under 12 years");
  await expect(details).toContainText("More than 5 g in one day can cause headaches.");
  await expect(details).toContainText("Most adults can have up to 3 g a day.");
  await expect(details).toContainText("Ask a doctor if you are not sure.");
  // What the AI invented never gets here.
  await expect(details).not.toContainText("heals");

  const source = details.getByRole("link", { name: `Source: MedlinePlus, ${name}` }).first();
  await expect(source).toHaveAttribute("href", /^https:\/\/medlineplus\.gov\//);
  // On a phone the warnings with their sources stand above this part.
  const proof = details
    .locator("dl > div")
    .filter({ has: page.getByRole("term").getByText("What it is", { exact: true }) })
    .getByRole("button", { name: "What the source says" });
  await expect(details.getByText(rootSays.what)).toBeHidden();
  await proof.click();
  await expect(proof).toHaveAttribute("aria-expanded", "true");
  await expect(details.getByText(rootSays.what)).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("button", { name: "Back to the result" }).click();
  await expect(tile).toContainText(mark);
  await expect(section(page, "Allergens")).toContainText(`Found in ${name}`);
  await showList(page);
  await expect(tile).toContainText("Avoid or limit it");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test("the next shopper gets it from the database at once", async ({ page, browser }) => {
  const name = newName();
  await explain(page, name);
  await expect(ingredient(page, name)).toContainText(mark, { timeout: 20_000 });
  expect(await db.ingredient.count({ where: { name } })).toBe(1);

  const other = await (await browser.newContext()).newPage();
  const answer = other.waitForResponse("**/api/scan/explain");
  await explain(other, `Salt, ${name}`);
  expect((await (await answer).json()).looking).toEqual([]);
  await expect(ingredient(other, name)).toContainText(mark);
  await other.context().close();
});

test("a word that no source knows costs nothing and is not guessed", async ({ page }) => {
  const name = newName("Barn zzyx");
  await explain(page, `Salt, ${name}`);
  const details = await open(page, name);
  await expect(details).toContainText("We looked in official sources and found nothing", {
    timeout: 20_000,
  });
  await expectAccessible(page);
  const word = await db.unknownIngredient.findFirstOrThrow({ where: { sample: name } });
  expect(word.isSearching).toBe(false);
  expect(word.searchAgainAt!.getTime()).toBeGreaterThan(Date.now() + 29 * 24 * 60 * 60 * 1000);
});

test("a reviewer compares it with the source, and the mark goes away", async ({ page }) => {
  const name = newName();
  await explain(page, name);
  await expect(ingredient(page, name)).toContainText(mark, { timeout: 20_000 });

  const { email, password } = reviewer;
  await page.request.post("/api/auth/sign-in/email", { data: { email, password } });
  await page.goto(`/admin/records/${name.toLowerCase().replaceAll(" ", "-")}`);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  const limit = page.getByRole("listitem").filter({ hasText: "Most adults can have up to 3 g a day." });
  await expect(limit).toContainText(rootSays.limit);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "It matches the source" }).click();
  await expect
    .poll(async () => (await db.ingredient.findFirst({ where: { name } }))?.status)
    .toBe("VERIFIED");

  await explain(page, name);
  const details = await open(page, name);
  await expect(details).toContainText("Checked by our team");
  await expect(details).not.toContainText("Found by AI");
});
