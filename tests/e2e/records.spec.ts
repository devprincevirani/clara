import { randomInt } from "node:crypto";
import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
  ingredient,
} from "./helpers";
import { admin, reviewer } from "./staff-accounts";

/** Attempts are counted for each address, so every test gets its own. */
const ownAddress = () => {
  const part = () => randomInt(1, 255);
  return { "x-forwarded-for": `10.${part()}.${part()}.${part()}` };
};
test.use({ extraHTTPHeaders: async ({}, provide) => provide(ownAddress()) });

/**
 * All tests share one database, so each one works with its own record. The
 * name has only letters, because a number could be read as an additive.
 */
const newName = (kind = "Test berry") =>
  `${kind} ${Array.from({ length: 9 }, () => String.fromCharCode(97 + randomInt(26))).join("")}`;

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

/** Records that go away again. They come last, so no other test steps on them. */
const lastOnes = "Zebra berry";

const save = (page: Page) => page.getByRole("button", { name: "Save the record" });
const matches = (page: Page) => page.getByRole("button", { name: "It matches the source" });
/** The line that says what has happened. */
const said = (page: Page) => page.getByRole("main").getByRole("status");

/** Taps a document and types the place in it. */
async function addSource(page: Page, document: string, place: string) {
  await page.getByRole("button", { name: document }).click();
  await expect(page.getByLabel("Place in the document").last()).toBeFocused();
  await page.keyboard.type(place);
}

/** Writes a record with the form, and ends on its page. Gives its address. */
async function writeRecord(page: Page, name: string) {
  await page.goto("/admin/records/new");
  await page.getByLabel("Name", { exact: true }).fill(name);
  await page.getByRole("radio", { name: /^Food/ }).check();
  await page.getByLabel("What it is").fill("A berry that exists only in this test.");
  await addSource(page, "FSSAI", "Regulation 5(2)(d)");
  await save(page).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(said(page)).toHaveText("Saved. It is not checked yet.");
  return new URL(page.url()).pathname;
}

const toAddress = (name: string) => `/admin/records/${name.toLowerCase().replaceAll(" ", "-")}`;

/** What a shopper reads about a record. The label can use another name for it. */
async function shopperReads(page: Page, name: string, onLabel = name) {
  await explain(page, `Salt, ${onLabel}`);
  await ingredient(page, name).getByRole("button").first().click();
  return page.getByRole("dialog");
}

test("the record pages are closed without a login", async ({ page }) => {
  for (const path of ["new", "sugar", "sugar/change"]) {
    await page.goto(`/admin/records/${path}`);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
});

test("an unknown record offers a way back", async ({ page }) => {
  await signIn(page, reviewer);
  for (const path of ["no-such-record", "no-such-record/change"]) {
    expect((await page.goto(`/admin/records/${path}`))?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Go to the staff area" })).toBeVisible();
  }
});

test("a reviewer writes a record, checks it and takes the check back", async ({ page }) => {
  const name = newName();
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  expect(address).toBe(toAddress(name));
  await expect(page).toHaveTitle(new RegExp(name));
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // Shoppers get it at once, and read that nobody has checked it.
  const shopper = await shopperReads(page, name);
  await expect(shopper).toContainText("A berry that exists only in this test.");
  await expect(shopper).toContainText("Not checked yet");

  // Everything that is needed to compare. The buttons need no scrolling.
  await page.goto(address);
  const source = page.getByRole("link", { name: /Regulation 5\(2\)\(d\)/ });
  await expect(source).toHaveAttribute("href", /^https:\/\/www\.fssai\.gov\.in\//);
  await expect(source).toHaveAttribute("target", "_blank");
  for (const button of [
    matches(page),
    page.getByRole("link", { name: "Change it" }),
    page.getByRole("button", { name: "Later" }),
  ]) {
    await expect(button).toBeInViewport({ ratio: 1 });
  }

  // The next record comes by itself. Its name has the focus, not a button.
  await matches(page).click();
  await expect(said(page)).toHaveText(`${name} is checked.`);
  await expect(page).not.toHaveURL(new RegExp(`${address}$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  // Next.js puts the title back a moment after the new content.
  await expect(page).toHaveTitle(/ \| Clara staff$/);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("button", { name: `Undo: ${name}` }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${address}$`));
  await expect(page.getByRole("article")).toContainText("Not checked yet");

  // Checked again, and now it stays.
  await page.reload();
  await matches(page).click();
  await expect(said(page)).toHaveText(`${name} is checked.`);
  await page.goto(address);
  await expect(said(page)).toHaveText(new RegExp(`^Checked by ${reviewer.name} on .+ 20\\d\\d\\.$`));
  await expect(matches(page)).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // Shoppers read the date, and nothing about the person.
  const checked = await shopperReads(page, name);
  await expect(checked).toContainText(/Checked by our team on .+ 20\d\d/);
  expect(await page.content()).not.toContain(reviewer.name);

  await page.goto(address);
  await page.getByRole("button", { name: "Take the check back" }).click();
  await expect(matches(page)).toBeVisible();
  await expect(page.getByRole("article")).toContainText("Not checked yet");
});

test("the Back button does not show an old state", async ({ page }) => {
  const name = newName();
  await signIn(page, reviewer);
  await writeRecord(page, name);
  await matches(page).click();
  await expect(said(page)).toHaveText(`${name} is checked.`);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByRole("button", { name: "Take the check back" })).toBeVisible();
});

test("nobody checks a text that somebody has changed meanwhile", async ({ page, browser }) => {
  const name = newName(lastOnes);
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);

  const other = await openSecond(browser, admin);
  await other.goto(`${address}/change`);
  await other.getByLabel("Point to check").fill("This sentence is new.");
  await save(other).click();
  await expect(said(other)).toHaveText("Saved. It is not checked yet.");

  await expect(page.getByText("This sentence is new.")).toHaveCount(0);
  await matches(page).click();
  await expect(said(page)).toContainText("Somebody changed this record after you opened it.");
  await expect(page.getByText("This sentence is new.")).toBeVisible();
  await expect(matches(page)).toBeVisible();
  await expect(page).toHaveTitle(new RegExp(name));
  await expectAccessible(page);

  // Then the other person checks it first.
  await matches(other).click();
  await expect(said(other)).toHaveText(`${name} is checked.`);
  await matches(page).click();
  await expect(said(page)).toHaveText("Somebody else has checked this record.");
  await expect(page.getByRole("button", { name: "Take the check back" })).toBeVisible();

  // And in the end it is removed.
  await other.goto(`${address}/change`);
  await other.getByRole("button", { name: "Remove the record" }).click();
  await other.getByRole("alertdialog").getByRole("button", { name: "Remove the record" }).click();
  await expect(other).toHaveURL(/\/admin$/);
  await page.getByRole("button", { name: "Take the check back" }).click();
  await expect(page.getByRole("link", { name: "Go to the staff area" })).toBeVisible();
  await other.context().close();
});

test("the keyboard goes from record to record", async ({ page }) => {
  const name = newName();
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  const heading = page.getByRole("heading", { level: 1 });

  await page.keyboard.press("ArrowRight");
  await expect(heading).not.toHaveText(name);
  await expect(heading).toBeFocused();
  await expect(page).not.toHaveURL(new RegExp(`${address}$`));
  await page.goto(address);
  // The page is visible a moment before its keys work, so a person presses again.
  await expect(async () => {
    await page.keyboard.press("ArrowLeft");
    await expect(heading).not.toHaveText(name, { timeout: 1000 });
  }).toPass();
  await expect(heading).toBeFocused();

  // The whole job without a mouse.
  await page.goto(address);
  const source = page.getByRole("link", { name: /Regulation 5\(2\)\(d\)/ });
  for (let tab = 0; tab < 12; tab++) {
    await page.keyboard.press("Tab");
    if (await source.evaluate((node) => node === document.activeElement)) break;
  }
  await expect(source).toBeFocused();
  await page.keyboard.press("Tab");
  // Where the sources stand below the card, a button beside the answer opens them.
  const openSource = page.getByRole("link", { name: /^Open the source/ });
  if (await openSource.isVisible()) {
    await expect(openSource).toBeFocused();
    await expect(openSource).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Tab");
  }
  await expect(matches(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(said(page)).toHaveText(`${name} is checked.`);
});

test("on a touch screen a swipe brings the next record", async ({ page, hasTouch }) => {
  test.skip(!hasTouch, "No touch screen here.");
  const name = newName();
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  const heading = page.getByRole("heading", { level: 1 });

  const finger = await page.context().newCDPSession(page);
  const swipe = async (from: number, to: number) => {
    const y = page.viewportSize()!.height / 2;
    const at = (x: number) => ({ touchPoints: [{ x, y }] });
    await finger.send("Input.dispatchTouchEvent", { type: "touchStart", ...at(from) });
    for (const part of [0.3, 0.6, 1]) {
      const x = from + (to - from) * part;
      await finger.send("Input.dispatchTouchEvent", { type: "touchMove", ...at(x) });
    }
    await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await swipe(250, 60);
  await expect(heading).not.toHaveText(name);
  await page.goto(address);
  await swipe(60, 250);
  await expect(heading).not.toHaveText(name);
});

test("a changed record has to be checked again, and shoppers get the new text", async ({ page }) => {
  const name = newName();
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  await matches(page).click();
  await expect(said(page)).toHaveText(`${name} is checked.`);

  // Opened and saved without a change: the check stays.
  await page.goto(address);
  await page.getByRole("link", { name: "Change it" }).click();
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue(name);
  await expect(page.getByText("a person has to check it again")).toHaveCount(0);
  await save(page).click();
  await expect(said(page)).toHaveText("Nothing was changed.");
  await expect(page.getByRole("article")).not.toContainText("Not checked yet");

  await page.getByRole("link", { name: "Change it" }).click();
  await page.getByLabel("Why it is used").fill("It gives the test a taste.");
  await expect(page.getByText("a person has to check it again")).toBeVisible();
  // The card shows the text while it is typed.
  const card = page.getByRole("region", { name: "What a shopper reads" });
  await expect(card).toContainText("It gives the test a taste.");

  await page.getByRole("checkbox", { name: "Milk" }).check();
  await expect(card).toContainText("If you have an allergy, always check the original label.");
  await page.getByRole("checkbox", { name: "Yes, it is an added sugar" }).check();
  await page.getByLabel("Other names on labels").fill(`${name} powder`);
  await page.keyboard.press("Enter");
  await page.getByLabel("Other names on labels").fill(`${name} juice`);
  await page.getByRole("button", { name: `Remove ${name} powder` }).click();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await save(page).click();
  await expect(said(page)).toHaveText("Saved. It is not checked yet.");
  await expect(page.getByRole("article")).toContainText("Not checked yet");
  await expect(page.getByRole("article")).toContainText(`${name} juice`);
  await expect(page.getByText(`${name} powder`)).toHaveCount(0);

  const shopper = await shopperReads(page, name, `${name} juice`);
  await expect(shopper).toContainText("It gives the test a taste.");
  await expect(shopper).toContainText("Not checked yet");
  await expect(shopper).toContainText("Milk");
});

test("the form explains every mistake and keeps the text", async ({ page }) => {
  const name = newName();
  await signIn(page, reviewer);
  // A word that somebody has answered meanwhile: then the form is empty.
  await page.goto("/admin/records/new?word=01a2c672-0000-7688-a242-000000000000");
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await save(page).click();
  for (const text of [
    "Type a name.",
    "Choose food or additive.",
    "Say what it is.",
    "Add a source. Without one, nobody can check the record.",
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  const nameField = page.getByLabel("Name", { exact: true });
  await expect(nameField).toBeFocused();
  await expectAccessible(page);

  // A name and a number that belong to other records.
  await nameField.fill("Sucrose");
  await expect(page.getByText("Type a name.")).toHaveCount(0);
  await page.getByRole("radio", { name: /^Additive/ }).check();
  await page.getByLabel("What it is").fill("It is safe to eat.");
  await page.getByLabel("INS number").fill("many");
  await addSource(page, "Codex", "Test berry, INS 100");
  await save(page).click();
  await expect(page.getByText("Take out the word “safe”.")).toBeVisible();
  await expect(page.getByLabel("What it is")).toBeFocused();
  await expect(page.getByText("This is not an INS number.")).toBeVisible();
  await expect(page.getByText("Choose at least one job.")).toBeVisible();
  await expect(page.getByLabel("What it is")).toHaveValue("It is safe to eat.");
  await expectAccessible(page);

  await page.getByLabel("What it is").fill("A pretend additive.");
  await page.getByLabel("INS number").fill("E 211");
  // The search knows other names of a job too.
  await page.getByRole("searchbox", { name: "Find a job" }).fill("leavening");
  await expect(page.getByRole("checkbox")).toHaveCount(9);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("checkbox", { name: "Raising agent" })).toBeChecked();
  await save(page).click();
  await expect(page.getByText("“Sucrose” is already a name of Sugar.")).toBeVisible();
  await expect(nameField).toBeFocused();
  await expect(page.getByRole("link", { name: "Open Sugar" })).toHaveAttribute(
    "href",
    "/admin/records/sugar",
  );

  await nameField.fill(name);
  await save(page).click();
  await expect(page.getByText("INS 211 already belongs to Sodium benzoate.")).toBeVisible();
  await expect(page.getByLabel("INS number")).toBeFocused();
  await page.getByLabel("INS number").fill("");

  // Another document needs all four fields, and a real address.
  await page.getByRole("button", { name: "Add a source" }).click();
  await page.getByRole("button", { name: "Another document" }).click();
  await expect(page.getByLabel("Who wrote it")).toBeFocused();
  await page.getByLabel("Who wrote it").fill("Test office");
  await page.getByLabel("Title of the document").fill("Berries");
  await page.getByLabel("Web address").fill("example.com");
  await page.getByLabel("Place in the document").last().fill("Page 1");
  await save(page).click();
  await expect(page.getByText("Use an address that starts with https://.")).toBeVisible();
  await expect(page.getByLabel("Web address")).toBeFocused();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Remove this source" }).last().click();
  await expect(page.getByLabel("Web address")).toHaveCount(0);

  await save(page).click();
  await expect(said(page)).toHaveText("Saved. It is not checked yet.");
  await expect(page.getByRole("article")).toContainText("Raising agent");
});

test("nothing can be typed before the form can keep it", async ({ page }) => {
  await signIn(page, reviewer);
  // Our code never arrives, as for a moment on a slow phone.
  await page.route("**/_next/static/**/*.js*", (route) => route.abort());
  await page.goto("/admin/records/new");
  await expect(page.getByLabel("Name", { exact: true })).toBeDisabled();
  await expect(save(page)).toBeDisabled();
});

test("a change never writes over the change of somebody else", async ({ page, browser }) => {
  const name = newName();
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  await page.goto(`${address}/change`);
  await page.getByLabel("What it is").fill("My own text.");

  const other = await openSecond(browser, reviewer);
  await other.goto(`${address}/change`);
  await other.getByLabel("What it is").fill("The text of somebody else.");
  await save(other).click();
  await expect(said(other)).toHaveText("Saved. It is not checked yet.");

  // It stays refused, however often somebody presses the button.
  for (let time = 0; time < 2; time++) {
    await save(page).click();
    await expect(page.getByText("Somebody else changed this record")).toBeVisible();
    await expect(page.getByLabel("What it is")).toHaveValue("My own text.");
  }
  await expect(page.getByRole("link", { name: "Open the new text" })).toHaveAttribute("href", address);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Save my text instead" }).click();
  await expect(page.getByRole("article")).toContainText("My own text.");
  await other.context().close();
});

test("text that is not saved is not lost by accident", async ({ page }) => {
  await signIn(page, reviewer);
  await page.goto("/admin/records/new");
  await page.getByLabel("What it is").fill("Not saved.");
  let asked = 0;
  page.on("dialog", (dialog) => {
    asked += 1;
    return asked === 1 ? dialog.dismiss() : dialog.accept();
  });
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page.getByLabel("What it is")).toHaveValue("Not saved.");
  expect(asked).toBe(1);
  await page.getByRole("link", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  expect(asked).toBe(2);
});

test("only an admin removes a record", async ({ page }) => {
  const name = newName(lastOnes);
  await signIn(page, reviewer);
  const address = await writeRecord(page, name);
  for (const path of ["", "/change"]) {
    const source = await (await page.request.get(`${address}${path}`)).text();
    expect(source).toContain(name);
    for (const secret of ["Remove this record", "Remove the record", "AI settings", "AI model"]) {
      expect(source).not.toContain(secret);
    }
  }

  await page.context().clearCookies();
  await signIn(page, admin);
  await page.goto(`${address}/change`);
  await page.getByRole("button", { name: "Remove the record" }).click();
  const question = page.getByRole("alertdialog");
  await expect(question).toContainText(`Remove ${name}?`);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await question.getByRole("button", { name: "Cancel" }).click();
  await expect(question).toHaveCount(0);
  await page.getByRole("button", { name: "Remove the record" }).click();
  await question.getByRole("button", { name: "Remove the record" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  expect((await page.goto(address))?.status()).toBe(404);

  // Shoppers read again that Clara does not know it.
  await expect(await shopperReads(page, name)).toContainText("Not enough information");
});
