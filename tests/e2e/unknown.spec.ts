import { randomInt } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
  ingredient,
} from "./helpers";
import { sendUnknown } from "./send-unknown";
import { admin, reviewer } from "./staff-accounts";

/** Attempts are counted for each address, so every test gets its own. */
const ownAddress = () => {
  const part = () => randomInt(1, 255);
  return { "x-forwarded-for": `10.${part()}.${part()}.${part()}` };
};
test.use({ extraHTTPHeaders: async ({}, provide) => provide(ownAddress()) });

/**
 * All tests share one database, so each one works with its own words. Only
 * letters, because a number could be read as an additive.
 */
const newWord = () =>
  `Testleaf ${Array.from({ length: 9 }, () => String.fromCharCode(97 + randomInt(26))).join("")}`;

async function signIn(page: Page, { email, password }: typeof admin | typeof reviewer) {
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email, password },
  });
  expect(response.ok()).toBe(true);
}

/** Somebody else, on another computer. */
async function openSecond(browser: Browser, person: typeof admin | typeof reviewer) {
  const context = await browser.newContext({ extraHTTPHeaders: ownAddress() });
  const page = await context.newPage();
  await signIn(page, person);
  return page;
}

/** The word on the top slip. */
const slip = (page: Page, word: string) =>
  page.getByRole("heading", { level: 2, name: word, exact: true });
const inList = (page: Page, word: string) =>
  page.getByRole("region", { name: "All of them" }).getByRole("button", { name: word });
/** What the page says. Not the search, and not the tools of the browser. */
const said = (page: Page) =>
  page.getByRole("main").getByRole("status").filter({ hasText: /\S/ });
const same = (page: Page) => page.getByRole("button", { name: "Another name for" });
const notOne = (page: Page) => page.getByRole("button", { name: "Not an ingredient" });
const undo = (page: Page) => page.getByRole("button", { name: "Undo" });
const picker = (page: Page) => page.getByRole("dialog", { name: "is another name for" });

/** Takes the word out of the list, wherever it stands there. */
async function openWord(page: Page, word: string) {
  await page.goto("/admin/unknown");
  await inList(page, word).click();
  await expect(slip(page, word)).toBeVisible();
  await expect(slip(page, word)).toBeFocused();
}

/** Fills the form for a record, and saves it. */
async function fillRecord(page: Page, allergen?: string) {
  await page.getByRole("radio", { name: /^Food/ }).check();
  await page.getByLabel("What it is").fill("A leaf that exists only in this test.");
  if (allergen) await page.getByRole("checkbox", { name: allergen }).check();
  await page.getByRole("button", { name: "FSSAI" }).click();
  await expect(page.getByLabel("Place in the document").last()).toBeFocused();
  await page.keyboard.type("Regulation 5(2)(d)");
  await page.getByRole("button", { name: "Save the record" }).click();
}

/** Writes a record and gives its address. */
async function writeRecord(page: Page, name: string, allergen?: string) {
  await page.goto("/admin/records/new");
  await page.getByLabel("Name", { exact: true }).fill(name);
  await fillRecord(page, allergen);
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page).not.toHaveURL(/\/new$/);
  return new URL(page.url()).pathname;
}

/** What a shopper reads about the word. Its record may have another name. */
async function shopperReads(page: Page, word: string, name = word) {
  await explain(page, `Salt, ${word}`);
  await ingredient(page, name).getByRole("button").first().click();
  return page.getByRole("dialog");
}

test("the unknown words are closed without a login", async ({ page }) => {
  for (const path of ["/admin/unknown", "/admin/unknown?written=sugar"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("a reviewer sees nothing about AI beside the words", async ({ page }) => {
  await sendUnknown(page, newWord());
  await signIn(page, reviewer);
  const source = await (await page.request.get("/admin/unknown")).text();
  expect(source).toContain("Not an ingredient");
  for (const secret of ["AI settings", "AI model", "reads photos", "Pretend AI"]) {
    expect(source).not.toContain(secret);
  }
});

test("a word that is no ingredient leaves, and comes back with Undo", async ({ page }) => {
  const word = newWord();
  await sendUnknown(page, word);
  await signIn(page, reviewer);
  await openWord(page, word);
  await expect(page).toHaveTitle(/^Words Clara did not know/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /^\d+ words? Clara did not know$/,
  );
  await expect(inList(page, word)).toHaveAttribute("aria-current", "true");
  // Every answer is in reach without scrolling.
  for (const answer of [page.getByRole("link", { name: "Write a record" }), same(page), notOne(page)]) {
    await expect(answer).toBeInViewport({ ratio: 1 });
  }
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await notOne(page).click();
  await expect(said(page)).toContainText(`“${word}” is not an ingredient.`);
  await expect(slip(page, word)).toHaveCount(0);
  await expect(inList(page, word)).toHaveCount(0);
  await expect(undo(page)).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await undo(page).click();
  await expect(slip(page, word)).toBeVisible();
  await expect(slip(page, word)).toBeFocused();
  await expect(said(page)).toHaveText(`“${word}” is back.`);
  await expect(inList(page, word)).toHaveCount(1);
  await expect(undo(page)).toHaveCount(0);

  // It stays away, also when shoppers send it again.
  await notOne(page).click();
  await expect(said(page)).toContainText(`“${word}” is not an ingredient.`);
  await sendUnknown(page, word);
  await page.goto("/admin/unknown");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(inList(page, word)).toHaveCount(0);
});

test("a word becomes another name for a record", async ({ page }) => {
  const [word, name] = [newWord(), newWord()];
  await signIn(page, reviewer);
  const address = await writeRecord(page, name, "Milk");
  await page.getByRole("button", { name: "It matches the source" }).click();
  await expect(said(page)).toContainText(`${name} is checked.`);

  await sendUnknown(page, word);
  await openWord(page, word);
  await same(page).click();
  await expect(picker(page)).toContainText("Sunflower lecithin is not soy lecithin.");
  // Nothing is chosen for the person.
  await expect(picker(page).getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(picker(page).getByRole("button", { name: "Yes, the same thing" })).toHaveCount(0);
  await expect(picker(page).getByRole("radio", { name: "Allergen: Soy Soy lecithin" })).toBeAttached();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // The search also finds other names, and says which one it was.
  const search = picker(page).getByRole("searchbox", { name: "Find a record" });
  await search.fill("sucrose");
  await expect(picker(page).getByRole("radio")).toHaveCount(1);
  await expect(picker(page)).toContainText("Also: Sucrose");
  await picker(page).getByRole("radio", { name: "Sugar" }).check();
  await search.fill("no such record");
  await expect(picker(page)).toContainText("No record has this name.");
  await expect(picker(page).getByRole("link", { name: "Write a record" })).toBeVisible();
  // What cannot be seen cannot be the answer.
  await expect(picker(page).getByRole("button", { name: "Yes, the same thing" })).toHaveCount(0);

  await search.fill(name);
  await picker(page).getByRole("radio", { name }).check();
  await expect(picker(page)).toContainText(`Is “${word}” exactly the same as ${name}?`);
  await expect(picker(page)).toContainText(`Shoppers will then see this allergen for “${word}” too.`);
  await expect(picker(page)).toContainText(`${name} must be checked again after this.`);
  await expect(picker(page).getByRole("button", { name: "Yes, the same thing" })).toBeInViewport({
    ratio: 1,
  });
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await picker(page).getByRole("button", { name: "Yes, the same thing" }).click();

  await expect(picker(page)).toHaveCount(0);
  await expect(said(page)).toContainText(`“${word}” is another name for ${name} now.`);
  await expect(inList(page, word)).toHaveCount(0);

  // Shoppers get the record at once, and nothing about the staff.
  const shopper = await shopperReads(page, word, name);
  await expect(shopper).toContainText("A leaf that exists only in this test.");
  await expect(shopper).toContainText("Milk");
  await expect(shopper).toContainText("Not checked yet");
  expect(await page.content()).not.toContain(reviewer.name);

  await page.goto(address);
  await expect(page.getByRole("article")).toContainText(word);
  await expect(page.getByRole("button", { name: "It matches the source" })).toBeVisible();
});

test("Undo takes the other name away again", async ({ page }) => {
  const [word, name] = [newWord(), newWord()];
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  await sendUnknown(page, word);
  await openWord(page, word);
  await same(page).click();
  await picker(page).getByRole("searchbox").fill(name);
  await picker(page).getByRole("radio", { name }).check();
  await picker(page).getByRole("button", { name: "Yes, the same thing" }).click();
  await undo(page).click();
  await expect(slip(page, word)).toBeFocused();
  await expect(said(page)).toHaveText(`“${word}” is back.`);

  const shopper = await shopperReads(page, word);
  await expect(shopper).toContainText("Not enough information");
  await page.goto(address);
  await expect(page.getByRole("article")).toContainText(name);
  await expect(page.getByText(word)).toHaveCount(0);
});

test("a word gets its own record", async ({ page }) => {
  const word = newWord();
  await sendUnknown(page, word);
  await signIn(page, reviewer);
  await openWord(page, word);

  // Back from the form leads to the same word.
  await page.getByRole("link", { name: "Write a record" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(word);
  await page.goBack();
  await expect(slip(page, word)).toBeVisible();

  await page.getByRole("link", { name: "Write a record" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(word);
  await fillRecord(page);
  await expect(page).toHaveURL(/\/admin\/unknown\?written=testleaf-/);
  await expect(said(page)).toHaveText(`${word} has a record now. It is not checked yet.`);
  await expect(inList(page, word)).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("link", { name: "Check it" }).click();
  await expect(page.getByRole("heading", { level: 1, name: word })).toBeVisible();
  const shopper = await shopperReads(page, word);
  await expect(shopper).toContainText("A leaf that exists only in this test.");
  await expect(shopper).toContainText("Not checked yet");
});

test("two people never answer the same word", async ({ page, browser }) => {
  const word = newWord();
  await sendUnknown(page, word);
  await signIn(page, reviewer);
  const other = await openSecond(browser, admin);
  await openWord(page, word);
  await openWord(other, word);
  await same(page).click();
  await picker(page).getByRole("searchbox").fill("sucrose");
  await picker(page).getByRole("radio", { name: "Sugar" }).check();

  await notOne(other).click();
  await expect(said(other)).toContainText(`“${word}” is not an ingredient.`);
  // Refused, so Sugar stays as it is.
  await picker(page).getByRole("button", { name: "Yes, the same thing" }).click();
  await expect(picker(page)).toHaveCount(0);
  await expect(said(page)).toContainText(`Somebody else has already answered “${word}”`);
  await expect(undo(page)).toHaveCount(0);
  await expect(inList(page, word)).toHaveCount(0);
  await expectAccessible(page);

  // The same with the third answer.
  await undo(other).click();
  await expect(slip(other, word)).toBeVisible();
  await openWord(page, word);
  await notOne(other).click();
  await expect(said(other)).toContainText(`“${word}” is not an ingredient.`);
  await notOne(page).click();
  await expect(said(page)).toContainText(`Somebody else has already answered “${word}”`);
  await other.context().close();
});

test("the whole job works with the keyboard", async ({ page }) => {
  const [word, name] = [newWord(), newWord()];
  await signIn(page, reviewer);
  await writeRecord(page, name);
  await sendUnknown(page, word);
  await openWord(page, word);

  // From the word, Tab goes through the three answers.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Write a record" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(same(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(picker(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(picker(page)).toHaveCount(0);
  await expect(same(page)).toBeFocused();

  // The number keys answer too, but not while somebody types.
  await page.keyboard.press("2");
  const search = picker(page).getByRole("searchbox");
  await search.focus();
  await page.keyboard.type("3 1");
  await expect(search).toHaveValue("3 1");
  await search.fill(name);
  await page.keyboard.press("Enter");
  await expect(picker(page)).toBeVisible();
  await search.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(picker(page).getByRole("button", { name: "Yes, the same thing" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(said(page)).toContainText(`“${word}” is another name for ${name} now.`);
  await expect(same(page)).toBeFocused();

  await undo(page).focus();
  await page.keyboard.press("Enter");
  await expect(slip(page, word)).toBeFocused();
  await page.keyboard.press("3");
  await expect(said(page)).toContainText(`“${word}” is not an ingredient.`);
  await undo(page).click();
  await expect(slip(page, word)).toBeFocused();
  await page.keyboard.press("1");
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(word);
});

test("the Back button closes the records first, and then leaves the page", async ({ page }) => {
  const [word, name] = [newWord(), newWord()];
  await signIn(page, reviewer);
  await writeRecord(page, name);
  await sendUnknown(page, word);
  await page.goto("/admin");
  await page.getByRole("link", { name: "Answer these words" }).click();
  await inList(page, word).click();

  await same(page).click();
  await expect(picker(page)).toBeVisible();
  await page.goBack();
  await expect(picker(page)).toHaveCount(0);
  await expect(slip(page, word)).toBeVisible();

  // An answer leaves no extra step behind.
  await same(page).click();
  await picker(page).getByRole("searchbox").fill(name);
  await picker(page).getByRole("radio", { name }).check();
  await picker(page).getByRole("button", { name: "Yes, the same thing" }).click();
  await expect(said(page)).toContainText(`“${word}” is another name for ${name} now.`);
  await expect(picker(page)).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => window.history.scrollRestoration))
    .toBe("auto");
  await page.goBack();
  await expect(page).toHaveURL(/\/admin$/);
});

test("a very long word fits on its slip", async ({ page }) => {
  const word = `Partially hydrogenated vegetable fat of ${newWord()}`;
  await sendUnknown(page, word);
  await signIn(page, reviewer);
  await openWord(page, word);
  const room = await slip(page, word).evaluate((node: HTMLElement) => {
    const frame = node.parentElement!;
    return {
      below: frame.clientHeight - node.offsetHeight,
      beside: frame.clientWidth - node.scrollWidth,
    };
  });
  expect(room.below).toBeGreaterThanOrEqual(-2);
  expect(room.beside).toBeGreaterThanOrEqual(-1);
  await expect(notOne(page)).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScroll(page);

  // The line about it is short, so on a phone it hides no answer.
  await notOne(page).click();
  await expect(said(page)).toContainText("is not an ingredient.");
  await expect(undo(page)).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScroll(page);
  await undo(page).click();
  await expect(slip(page, word)).toBeVisible();
});
