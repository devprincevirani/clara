import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
  ingredient,
  ingredientNames,
  resultTitle,
  section,
  showList,
} from "./helpers";

const filter = (page: Page, name: string) =>
  page.getByRole("radio", { name: new RegExp(`^${name} \\d+$`) });

/** The large photo or clip in the details. */
const largePhoto = (page: Page) => page.locator("[data-large-photo]").locator("img, video");

async function openDetails(page: Page, item: Locator) {
  await item.getByRole("button").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

test("a typed list becomes a result that survives a reload", async ({ page }) => {
  await explain(page, "Milk solids, Sugar, Wheat bran. May contain nuts.");

  const check = async () => {
    await expect(resultTitle(page)).toHaveAccessibleName(/^3 ingredients.*1 added sugar/);
    const allergens = section(page, "Allergens");
    await expect(allergens).toContainText("Found in Milk solids");
    // Not in the database, but the name itself says wheat.
    await expect(allergens).toContainText("Found in Wheat bran");
    await expect(allergens).toContainText("may contain: Nuts and peanuts");
    await expect(allergens).toContainText("always check the original label");
    await expect(ingredient(page, /^Wheat bran/)).toContainText("Not enough information");
    await expect(ingredient(page, /^Sugar/)).toContainText("Added sugar");
    await filter(page, "Added sugar").check();
    await expect(section(page, "Every ingredient")).toContainText(
      "Added sugar comes from Sugar.",
    );
  };
  await check();
  await page.reload();
  await check();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("banner").getByRole("link", { name: "Fix the list" }).click();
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
  await expect(ingredientNames(page)).toHaveCount(3);
  await showList(page);
  await expect(ingredientNames(page)).toHaveCount(3);
  const lecithin = ingredient(page, /^Lecithin/);
  await expect(lecithin.getByText("helps oil and water stay mixed")).toBeVisible();
  await expect(lecithin.getByText("INS 322")).toBeVisible();
  await expect(section(page, "Every ingredient")).toContainText(
    "3 explanations are not checked yet.",
  );
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test("filters show the right ingredients, in the order of the label", async ({ page }) => {
  await explain(
    page,
    "Milk solids, Sugar, Citric acid (INS 330), Tartrazine (INS 211), Wheat bran, Citrc acid",
  );
  const names = ingredientNames(page);
  const all = [
    "Milk solids",
    "Sugar",
    "Citric acid",
    "Tartrazine",
    "Wheat bran",
    "Citrc acid",
  ];
  await expect(names).toHaveText(all);

  for (const [name, shown] of [
    ["Allergens", ["Milk solids", "Wheat bran"]],
    ["Please check", ["Tartrazine", "Citrc acid"]],
    ["Additives", ["Citric acid"]],
    ["Added sugar", ["Sugar"]],
    ["Not in our list", ["Wheat bran"]],
    ["All", all],
  ] as const) {
    const button = page.getByRole("radio", { name: `${name} ${shown.length}`, exact: true });
    await button.check();
    await expect(names).toHaveText([...shown]);
    // The change happens where the person looks.
    await expect(ingredient(page, new RegExp(`^${shown[0]}`))).toBeInViewport();
  }

  // The list keeps the filter, and the keyboard can change it.
  await filter(page, "All").focus();
  await page.keyboard.press("ArrowRight");
  await expect(filter(page, "Allergens")).toBeChecked();
  await showList(page);
  await expect(names).toHaveText(["Milk solids", "Wheat bran"]);
  await expectAccessible(page);
});

test("the filter Warnings shows every warning and every point to check", async ({ page }) => {
  await explain(page, "Salt, Flavour enhancer (INS 621), Wheat bran, Sugar, Colour (INS 102)");
  const items = section(page, "Every ingredient").getByRole("listitem");
  const warned = items.filter({ hasText: /Warning|Point to check/ }).getByRole("heading");
  const names = await warned.allTextContents();
  expect(names.length).toBeGreaterThan(0);
  expect(names.length).toBeLessThan(await items.count());

  await filter(page, "Warnings").check();
  await expect(ingredientNames(page)).toHaveText(names);
  await expect(filter(page, "Warnings")).toHaveAccessibleName(`Warnings ${names.length}`);
});

test("a filter that would show nothing is left out", async ({ page }) => {
  await explain(page, "Salt, Milk solids");
  await expect(page.getByText("We did not recognise an additive or an added sugar.")).toBeVisible();
  await expect(filter(page, "Allergens")).toBeVisible();
  for (const name of ["Please check", "Additives", "Added sugar", "Not in our list"]) {
    await expect(filter(page, name)).toHaveCount(0);
  }
});

test("details show the source, and Next goes on without closing", async ({ page }) => {
  await explain(page, "Salt, Flavour enhancer (INS 621), Wheat bran");
  // The whole tile can be tapped, not only the name.
  await ingredient(page, /^Monosodium glutamate/).click({ position: { x: 20, y: 20 } });

  const details = page.getByRole("dialog");
  await expect(details).toHaveAccessibleName(/^Monosodium glutamate \(?MSG\)?$/);
  await expect(details).toContainText("Not checked yet");
  await expect(details).toContainText("Not recommended for infants");
  await expect(details.getByRole("link", { name: /^FSSAI/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.fssai\.gov\.in\//,
  );
  await expect(details.getByText("2 of 3", { exact: true }).filter({ visible: true })).toHaveCount(1);
  await expectAccessible(page);

  const next = details.getByRole("button", { name: "Next ingredient" });
  const previous = details.getByRole("button", { name: "Previous ingredient" });
  for (const button of [
    next,
    previous,
    details.getByRole("button", { name: "Back to the result" }),
    details.getByRole("button", { name: "Salt" }),
  ]) {
    const box = await button.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);
    expect(box?.width).toBeGreaterThanOrEqual(44);
  }

  // With the keyboard, to the last one and back to the first.
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(details).toHaveAccessibleName("Wheat bran");
  await expect(next).toBeFocused();
  await expect(next).toBeDisabled();
  await previous.click();
  await previous.click();
  await expect(details).toHaveAccessibleName("Salt");

  // The focus goes to the tile we ended on, not to the one we came from.
  await page.keyboard.press("Escape");
  await expect(details).toBeHidden();
  await expect(ingredient(page, /^Salt/).getByRole("button")).toBeFocused();
});

test("every other ingredient is one tap or one arrow key away", async ({ page }) => {
  await explain(page, "Salt, Sugar, Colour (INS 150d), Wheat bran");
  const details = page.getByRole("dialog");
  await openDetails(page, ingredient(page, /^Salt/));
  await expect(details).toHaveAccessibleName("Salt");
  await details.getByRole("button", { name: "Sugar" }).click();
  await expect(details).toHaveAccessibleName("Sugar");
  await page.keyboard.press("ArrowRight");
  await expect(details).toHaveAccessibleName(/^Caramel IV/);
  await expect(details.getByRole("button", { name: /^Caramel IV/ })).toBeFocused();

  // On the clip the arrow keys move the clip.
  const slider = details.getByRole("slider");
  const start = await slider.inputValue();
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).not.toHaveValue(start);
  await expect(details).toHaveAccessibleName(/^Caramel IV/);

  await details.getByRole("button", { name: "Back to the result" }).click();
  await expect(details).toBeHidden();
  await expect(page).toHaveURL(/\/scan\/result$/);
});

test("Back closes the details and stays on the result", async ({ page }) => {
  await explain(page, "Milk solids, Sugar, Salt, Wheat bran");
  await filter(page, "Allergens").check();
  await expect(ingredientNames(page)).toHaveText(["Milk solids", "Wheat bran"]);
  const wheat = ingredient(page, /^Wheat bran/);
  // Scrolls there and waits until nothing moves.
  await wheat.hover();
  const place = await page.evaluate(() => scrollY);

  await openDetails(page, wheat);
  await page.goBack();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page).toHaveURL(/\/scan\/result$/);
  await expect(filter(page, "Allergens")).toBeChecked();
  await expect(ingredientNames(page)).toHaveText(["Milk solids", "Wheat bran"]);
  await expect(wheat.getByRole("button")).toBeFocused();
  expect(Math.abs((await page.evaluate(() => scrollY)) - place)).toBeLessThanOrEqual(2);

  // The details left nothing behind in the history.
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

for (const way of ["list", "details"] as const) {
  test(`a spelling mistake is corrected only after a yes, in the ${way}`, async ({ page }) => {
    await explain(page, "Salt, Citrc acid (1%)");
    await expect(page.getByText("We did not recognise an additive")).toBeVisible();
    await expect(section(page, "Allergens")).toContainText(
      "We are not sure about 1 ingredient",
    );
    const wrong = ingredient(page, /^Citrc acid/);
    await expect(wrong).toContainText("Please check");
    await expect(wrong).toContainText("Did you mean Citric acid?");
    await expect(section(page, "The full list")).toContainText("Salt, Citrc acid (1%)");

    if (way === "list") await showList(page);
    else await openDetails(page, wrong);
    await page.getByRole("button", { name: "Yes, it is Citric acid" }).click();

    const right = ingredient(page, /^Citric acid/);
    await expect(right).toContainText("Additive");
    await expect(wrong).toBeHidden();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(section(page, "The full list")).toContainText("Salt, Citric acid (1%)");
    await expect(right.getByRole("button")).toBeFocused();
  });
}

test("a name and number that differ are shown, not decided", async ({ page }) => {
  await explain(page, "Tartrazine (INS 211)");
  const tile = ingredient(page, /^Tartrazine/);
  await expect(tile).toContainText("Please check");
  await openDetails(page, tile);
  const details = page.getByRole("dialog");
  await expect(details).toContainText("Tartrazine and Sodium benzoate");
  await details.getByRole("link", { name: "Fix the list" }).click();
  await expect(page.getByRole("textbox", { name: "Ingredient 1" })).toHaveValue(
    "Tartrazine (INS 211)",
  );
  await page.goBack();
  await expect(resultTitle(page)).toBeVisible();
  await expect(details).toBeHidden();
});

test("no allergen found is never shown as proof", async ({ page }) => {
  await explain(page, "Salt");
  const allergens = section(page, "Allergens");
  await expect(allergens).toContainText(
    "We did not find an allergen in this text. That does not prove that the food is free of them.",
  );
  await expect(allergens).toContainText("always check the original label");
});

test("an ingredient we do not know never gets a photo", async ({ page }) => {
  await explain(page, "Salt, Wheat bran, Citrc acid, Tartrazine (INS 211)");
  const details = page.getByRole("dialog");
  const withoutPhoto = [/^Wheat bran/, /^Citrc acid/, /^Tartrazine/];

  for (const view of ["Photos", "List"]) {
    await page.getByRole("radio", { name: view, exact: true }).check();
    await expect(ingredient(page, /^Salt/).locator("img")).toHaveCount(1);
    for (const name of withoutPhoto) {
      await expect(ingredient(page, name).locator("img, video")).toHaveCount(0);
    }
  }

  await openDetails(page, ingredient(page, /^Salt/));
  await expect(largePhoto(page)).toHaveCount(1);
  for (const name of withoutPhoto) {
    await expect(details.getByRole("button", { name }).locator("img")).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await expect(details).toHaveAccessibleName(name);
    await expect(largePhoto(page)).toHaveCount(0);
  }
  await expect(details).toContainText("The name and the number do not match");
  await details.getByRole("button", { name: "Wheat bran" }).click();
  await expect(details).toContainText("Not enough information");
});

test("a label with one ingredient", async ({ page }) => {
  await explain(page, "Salt");
  await expect(resultTitle(page)).toHaveAccessibleName(/^1 ingredient\b(?!s)/);
  await expect(ingredientNames(page)).toHaveText(["Salt"]);
  await expect(ingredient(page, /^Salt/)).toBeInViewport();
  // Nothing to choose, and nowhere to go on to.
  await expect(page.getByRole("radio", { name: /^All/ })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await openDetails(page, ingredient(page, /^Salt/));
  await expect(page.getByRole("button", { name: "Next ingredient" })).toHaveCount(0);
  await expectAccessible(page);
});

test("a label with 40 ingredients, most of them unknown", async ({ page }) => {
  const known = "Refined wheat flour, Sugar, Salt, Milk solids, Citric acid (INS 330)";
  const unknown =
    "Corn grits, Rice bran, Oat fibre, Pea protein, Onion powder, Garlic powder, " +
    "Tomato powder, Beetroot powder, Red chilli, Turmeric, Coriander, Cumin, Black pepper, " +
    "Fenugreek, Cardamom, Clove, Cinnamon, Nutmeg, Mace, Bay leaf, Star anise, Dry mango, " +
    "Dry ginger, Mint leaves, Curry leaves, Tamarind, Kokum, Pomegranate seed, Ajwain, " +
    "Asafoetida, Poppy seed, Melon seed, Lotus seed, Water chestnut, Amaranth";
  await explain(page, `${known}, ${unknown}`);
  await expect(resultTitle(page)).toHaveAccessibleName(/^40 ingredients/);
  const names = ingredientNames(page);
  // A phone and a tablet show a long list in two parts.
  const showAll = page.getByRole("button", { name: /^Show all 40/ });
  if (await showAll.isVisible()) {
    await expect(names).not.toHaveCount(40);
    await showAll.click();
  }
  await expect(names).toHaveCount(40);
  await expect(names.first()).toHaveText("Refined wheat flour");
  await expect(names.last()).toHaveText("Amaranth");

  // A larger tile would look like a larger amount.
  const sizes = await section(page, "Every ingredient")
    .getByRole("listitem")
    .evaluateAll((tiles) =>
      tiles.map((tile) => [tile.clientWidth, tile.clientHeight] as const),
    );
  for (const side of [0, 1] as const) {
    const lengths = sizes.map((size) => size[side]);
    expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThanOrEqual(1);
  }
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // From the first to the last one, and back to the tile of the last one.
  await openDetails(page, ingredient(page, /^Refined wheat flour/));
  const details = page.getByRole("dialog");
  await details.getByRole("button", { name: "Amaranth" }).click();
  await expect(
    details.getByText("40 of 40", { exact: true }).filter({ visible: true }),
  ).toHaveCount(1);
  await expect(details.getByRole("button", { name: "Amaranth" })).toBeInViewport();
  await page.keyboard.press("Escape");
  const last = ingredient(page, /^Amaranth/);
  await expect(last.getByRole("button")).toBeFocused();
  await expect(last).toBeInViewport();
});

test("the result does not load the 3D code", async ({ page }) => {
  await explain(page, "Salt, Raising agent (INS 500(ii))");
  // Without the scripts of the home page.
  await page.reload();
  await openDetails(page, ingredient(page, /^Sodium/));
  const files = await page.evaluate(() =>
    Promise.all(
      performance
        .getEntriesByType("resource")
        .filter(({ name }) => new URL(name).pathname.endsWith(".js"))
        .map(async ({ name }) => ({ name, code: await (await fetch(name)).text() })),
    ),
  );
  expect(files.length).toBeGreaterThan(0);
  const three = files.filter(({ code }) => code.includes("WebGLRenderer"));
  expect(three.map(({ name }) => name)).toEqual([]);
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
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.unroute("**/api/scan/explain");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(section(page, "The full list")).toContainText("Salt");
});

test("very long words do not break the page", async ({ page }) => {
  await explain(page, `Sugar, ${"Longname".repeat(12)}, INS 330 (${"x".repeat(90)})`);
  await expectNoSidewaysScroll(page);
  await showList(page);
  await expectNoSidewaysScroll(page);

  await openDetails(page, ingredient(page, /^Longname/));
  const overflow = await page
    .getByRole("dialog")
    .evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
