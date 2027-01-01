import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, expectNoSidewaysScroll, explain, resultTitle, section, unfold } from "./helpers";

/** The label on the home page, where every word opens into its food. */
const example = (page: Page) => page.getByRole("region", { name: "Tap a word" });
const word = (page: Page, name: string | RegExp) =>
  example(page).getByRole("button", { name });

/** Before our code runs, a tap on a word cannot do anything. */
async function openWord(page: Page, name: string | RegExp) {
  await expect(page.getByRole("button", { name: "Type the list" })).toBeEnabled();
  await word(page, name).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

for (const path of ["/", "/scan/check", "/scan/result", "/no-such-page"]) {
  test(`${path} fits the screen and is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
}

test("the example works on the home page without leaving it", async ({ page }) => {
  await page.goto("/");
  await expect(example(page)).toContainText("It is not a real product.");

  await openWord(page, "INS 621");
  const food = page.getByRole("dialog", { name: "Monosodium glutamate (MSG)" });
  await expect(food).toContainText("A flavour enhancer, often called MSG.");
  await expect(food).toContainText("Not recommended for infants below 12 months");
  await expect(food).toContainText("Not checked yet.");
  await expect(food.getByRole("link", { name: /^FSSAI/ })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.keyboard.press("Escape");
  await expect(food).toBeHidden();
  await expect(word(page, "INS 621")).toBeFocused();
});

test("the next food is one tap or one arrow key away", async ({ page }) => {
  await page.goto("/");
  await openWord(page, "Milk solids");
  const food = page.getByRole("dialog");
  await expect(food).toHaveAccessibleName(/^Milk solids/);
  // Our record has a photo, and an allergen always comes with the warning.
  await expect(food).toContainText("If you have an allergy, always check the original label.");

  await food.getByRole("button", { name: "Next ingredient" }).click();
  await expect(food).toHaveAccessibleName(/^Iodised salt|^Salt/);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(food).toHaveAccessibleName(/^Dextrose/);
  // The keyboard stays inside.
  for (let press = 0; press < 8; press++) {
    await page.keyboard.press("Tab");
    await expect(food.locator(":focus")).toHaveCount(1);
  }
  await food.getByRole("button", { name: "Close" }).click();
  await expect(food).toBeHidden();
  // The keyboard goes to the word of the food that was open last.
  await expect(word(page, "Dextrose")).toBeFocused();
});

test("a food without a record is never guessed", async ({ page }) => {
  await page.goto("/");
  await openWord(page, "Palm oil");
  const food = page.getByRole("dialog", { name: "Palm oil" });
  await expect(food).toContainText("Not enough information");
  await expect(food.locator("img, video")).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test("Back closes an opened word and stays on the page", async ({ page }) => {
  await page.goto("/no-such-page");
  await page.getByRole("link", { name: "Back to home" }).click();
  await openWord(page, "Sugar");
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/\/$/);
  await expect(word(page, "Sugar")).toBeFocused();

  // The word left nothing behind in the history.
  await page.goBack();
  await expect(page).toHaveURL(/\/no-such-page$/);
});

test("the home page shows what additives do, the allergens and the limits", async ({ page }) => {
  await page.goto("/");
  await expect(section(page, "See what additives do")).toContainText(
    "An emulsifier keeps them evenly mixed.",
  );
  const slider = page.getByRole("slider", { name: /^Compare oil and water/ });
  const before = Number(await slider.inputValue());
  await slider.press("ArrowRight");
  expect(Number(await slider.inputValue())).toBeGreaterThan(before);

  const allergens = section(page, "Allergens come first");
  await expect(allergens.getByRole("listitem")).toHaveCount(8);
  await expect(allergens).toContainText("always check the original label");

  for (const limit of ["No scores.", "No guessing.", "No saved photos."]) {
    await expect(page.getByText(limit, { exact: true })).toBeVisible();
  }
  await unfold(page, "Where the facts come from");
  for (const [name, address] of [
    ["FSSAI", /^https:\/\/www\.fssai\.gov\.in\//],
    ["Codex Alimentarius (FAO and WHO)", /^https:\/\/codex\.fao\.org\//],
  ] as const) {
    await expect(page.getByRole("link", { name, exact: true })).toHaveAttribute("href", address);
  }
});

test("the menu of a phone leads to every page", async ({ page }) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Menu" });
  test.skip(page.viewportSize()!.width >= 1024, "A wide screen has no menu.");
  const menu = page.getByRole("dialog", { name: "Menu" });
  await open.click();
  await expect(menu.getByRole("link", { name: "Scan a label" })).toBeVisible();
  // There is no result yet.
  await expect(menu.getByRole("link", { name: "Your last result" })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();

  await open.click();
  await menu.getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(menu).toBeHidden();

  await explain(page, "Salt");
  await open.click();
  await menu.getByRole("link", { name: "How Clara works" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await open.click();
  await menu.getByRole("link", { name: "Your last result" }).click();
  await expect(resultTitle(page)).toBeVisible();
});

test("the film loads only when somebody can see it", async ({ page }) => {
  const films: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith(".mp4")) films.push(request.url());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  expect(films).toEqual([]);
  await page.locator("video").scrollIntoViewIfNeeded();
  await expect.poll(() => films.length).toBeGreaterThan(0);

  // Some people ask their device for less movement. They get a photo.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("button", { name: "Type the list" })).toBeEnabled();
  await expect(page.locator("video")).toHaveCount(0);
});

test("the page works before the 3D code, and also without it", async ({ page }) => {
  // Also on a computer without a graphics chip this test needs the 3D code.
  await page.addInitScript(() => {
    WebGL2RenderingContext.prototype.getParameter = () => "Pretend graphics chip";
  });
  // The buttons at the moment when the browser asks for the file with "three".
  const asked: boolean[] = [];
  const buttons = page.getByRole("button", { name: /^(Choose a photo|Type the list)$/ });
  await page.route("**/*.js*", async (route) => {
    const ready = await buttons.evaluateAll(
      (all) => all.length === 2 && all.every((button) => !button.matches(":disabled")),
    );
    const response = await route.fetch();
    if (!(await response.text()).includes("WebGLRenderer")) {
      return route.fulfill({ response });
    }
    asked.push(ready);
    await route.abort();
  });
  const errors: Error[] = [];
  page.on("pageerror", (error) => errors.push(error));

  await page.goto("/");
  await expect.poll(() => asked.length).toBeGreaterThan(0);
  expect(asked).not.toContain(false);

  // The photo of the croissant stays, and everything else works.
  await expect(page.getByRole("img", { name: "A croissant" })).toBeVisible();
  await openWord(page, "Sugar");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Type the list" }).click();
  await expect(page.getByRole("textbox", { name: "Ingredient list" })).toBeFocused();
  expect(errors).toEqual([]);
  // More files may still be on their way.
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test("the photo button is on the first screen", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("button", { name: /^(Take|Choose) a photo$/ }).first();
  await expect(button).toBeInViewport({ ratio: 1 });
  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(56);
});

test("an unknown address shows our own 404 page", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("the keyboard reaches the skip link first", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
});
