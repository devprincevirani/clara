import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
  ingredient,
  section,
} from "./helpers";

test("a typed list becomes a result that survives a reload", async ({ page }) => {
  await explain(page, "Milk solids, Sugar, Wheat bran. May contain nuts.");

  const check = async () => {
    const allergens = section(page, "Allergens");
    await expect(allergens).toContainText("Found in Milk solids");
    // Not in the database, but the name itself says wheat.
    await expect(allergens).toContainText("Found in Wheat bran");
    await expect(allergens).toContainText("may contain: Nuts and peanuts");
    await expect(allergens).toContainText("always check the original label");
    await expect(section(page, "In short")).toContainText(
      "Added sugar comes from Sugar.",
    );
    await expect(ingredient(page, /^Sugar/)).toContainText("Added sugar");
    await expect(ingredient(page, /^Wheat bran/)).toContainText(
      "Not enough information",
    );
  };
  await check();
  await page.reload();
  await check();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("link", { name: "Fix the list" }).click();
  await expect(page.getByRole("textbox", { name: "Ingredient 1" })).toHaveValue(
    "Milk solids",
  );
  expect(page.url()).not.toContain("Milk");
});

test("every ingredient is listed once and explained without a tap", async ({ page }) => {
  await explain(
    page,
    "Noodles: Refined wheat flour, Salt. Tastemaker: Salt, Emulsifier (INS 322).",
  );
  const list = section(page, "Every ingredient");
  await expect(list.getByRole("listitem")).toHaveCount(3);
  await expect(ingredient(page, /^Lecithin/)).toContainText(
    "helps oil and water stay mixed",
  );
  await expect(ingredient(page, /^Lecithin/)).toContainText("INS 322");
  await expect(list).toContainText("3 explanations are not checked yet.");
});

test("details show the source, and Next goes on without closing", async ({ page }) => {
  await explain(page, "Salt, Flavour enhancer (INS 621), Wheat bran");
  const word = section(page, "The full list").getByRole("button", { name: "INS 621" });
  const box = await word.boundingBox();
  // A finger needs more room than a mouse.
  const touch = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  expect(box?.height).toBeGreaterThanOrEqual(touch ? 44 : 34);
  await word.click();

  const sheet = page.getByRole("dialog");
  await expect(sheet).toHaveAccessibleName("Monosodium glutamate (MSG)");
  await expect(sheet).toContainText("Not checked yet");
  await expect(sheet).toContainText("Not recommended for infants");
  await expect(sheet.getByRole("link", { name: /^FSSAI/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.fssai\.gov\.in\//,
  );
  await expect(sheet).toContainText("2 of 3");
  await expectAccessible(page);

  // With the keyboard, to the last one and back to the first.
  const next = sheet.getByRole("button", { name: "Next" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(sheet).toHaveAccessibleName("Wheat bran");
  await expect(next).toBeFocused();
  await expect(next).toBeDisabled();
  await sheet.getByRole("button", { name: "Previous" }).click();
  await sheet.getByRole("button", { name: "Previous" }).click();
  await expect(sheet).toHaveAccessibleName("Salt");

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(word).toBeFocused();
});

test("on a wide screen another word can be clicked at once", async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 1024, "Only for wide screens.");
  await explain(page, "Salt, Sugar");
  const label = section(page, "The full list");
  const sheet = page.getByRole("dialog");
  await label.getByRole("button", { name: "Salt" }).click();
  await expect(sheet).toHaveAccessibleName("Salt");
  await label.getByRole("button", { name: "Sugar" }).click();
  await expect(sheet).toHaveAccessibleName("Sugar");
  await page.getByRole("heading", { level: 1 }).click();
  await expect(sheet).toBeHidden();
});

test("a spelling mistake is corrected only after a yes", async ({ page }) => {
  await explain(page, "Salt, Citrc acid (1%)");
  await expect(section(page, "In short")).toContainText(
    "We did not recognise an additive.",
  );
  await expect(section(page, "Allergens")).toContainText(
    "We are not sure about 1 ingredient",
  );
  const row = ingredient(page, /^Citrc acid/);
  await expect(row).toContainText("Please check");
  await expect(row).toContainText("Did you mean Citric acid?");

  await row.getByRole("button", { name: "Yes, it is Citric acid" }).click();

  await expect(ingredient(page, /^Citric acid/)).toContainText("Additive");
  await expect(row).toBeHidden();
  await expect(section(page, "The full list")).toContainText("Salt, Citric acid (1%)");
});

test("a name and number that differ are shown, not decided", async ({ page }) => {
  await explain(page, "Tartrazine (INS 211)");
  await ingredient(page, /^Tartrazine/).getByRole("button").click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("Tartrazine and Sodium benzoate");
  await sheet.getByRole("link", { name: "Change the text" }).click();
  await expect(page.getByRole("textbox", { name: "Ingredient 1" })).toHaveValue(
    "Tartrazine (INS 211)",
  );
});

test("no allergen found is never shown as proof", async ({ page }) => {
  await explain(page, "Salt");
  const allergens = section(page, "Allergens");
  await expect(allergens).toContainText("That does not prove");
  await expect(allergens).toContainText("always check the original label");
});

test("the text box explains what is wrong", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Type the list" }).click();
  const field = page.getByRole("textbox", { name: "Ingredient list" });
  const submit = page.getByRole("button", { name: "Explain these ingredients" });
  // The cursor is already there.
  await expect(field).toBeFocused();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await submit.click();
  await expect(page.locator("#label-error")).toHaveText("Type at least one ingredient.");
  await expect(field).toBeFocused();

  await field.fill("a".repeat(5001));
  await submit.click();
  await expect(page.locator("#label-error")).toContainText("5,000 characters");
  await expect(page).toHaveURL(/\/$/);
});

test("a failed request keeps the text and can be tried again", async ({ page }) => {
  await page.route("**/api/scan/explain", (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Type the list" }).click();
  await page.getByRole("textbox").fill("Salt");
  await page.getByRole("button", { name: "Explain these ingredients" }).click();
  await expect(
    page.getByRole("heading", { name: "We could not read the list right now" }),
  ).toBeVisible();
  await expectAccessible(page);

  await page.unroute("**/api/scan/explain");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(section(page, "The full list")).toContainText("Salt");
});

test("very long words do not break the page", async ({ page }) => {
  await explain(page, `Sugar, ${"Longname".repeat(12)}, INS 330 (${"x".repeat(90)})`);
  await expectNoSidewaysScroll(page);

  await ingredient(page, /^Longname/).getByRole("button").click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  const overflow = await sheet.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
