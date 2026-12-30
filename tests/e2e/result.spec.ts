import { expect, test } from "@playwright/test";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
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
    await expect(section(page, "Added sugar")).toContainText("Number 2 of 3");
    await expect(section(page, "Not enough information")).toContainText(
      "Wheat bran",
    );
  };
  await check();
  await page.reload();
  await check();

  await page.getByRole("link", { name: "Change the text" }).click();
  await expect(page.getByRole("textbox")).toHaveValue(/^Milk solids, Sugar/);
  expect(page.url()).not.toContain("Milk");
});

test("the example opens details with sources", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try an example" }).click();
  await expect(page.getByText("It is not a real product.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  const word = section(page, "The full list").getByRole("button", {
    name: "INS 621",
  });
  const box = await word.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  await word.click();

  const sheet = page.getByRole("dialog", { name: "Monosodium glutamate (MSG)" });
  await expect(sheet).toContainText("Not checked yet");
  await expect(sheet).toContainText("Not recommended for infants");
  await expect(sheet.getByRole("link", { name: /^FSSAI/ })).toHaveAttribute(
    "href",
    /^https:\/\/www\.fssai\.gov\.in\//,
  );
  await expectAccessible(page);

  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(word).toBeFocused();
});

test("a spelling mistake is corrected only after a yes", async ({ page }) => {
  await explain(page, "Salt, Citrc acid (1%)");
  const toCheck = section(page, "Please compare with the pack");
  await expect(section(page, "In short")).toContainText(
    "We did not recognise an additive.",
  );

  await expect(section(page, "Allergens")).toContainText(
    "We are not sure about 1 ingredient",
  );
  await expect(toCheck).toContainText("Did you mean Citric acid?");

  await toCheck.getByRole("button", { name: /Citrc acid/ }).click();
  await page.getByRole("button", { name: "Yes, it is Citric acid" }).click();

  await expect(section(page, "Additives")).toContainText("Citric acid");
  await expect(toCheck).toBeHidden();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(section(page, "The full list")).toContainText(
    "Salt, Citric acid (1%)",
  );
});

test("a name and number that differ are shown, not decided", async ({ page }) => {
  await explain(page, "Tartrazine (INS 211)");
  await section(page, "Please compare with the pack")
    .getByRole("button")
    .click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toContainText("Tartrazine and Sodium benzoate");
  await sheet.getByRole("link", { name: "Change the text" }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Tartrazine (INS 211)");
});

test("no allergen found is never shown as proof", async ({ page }) => {
  await explain(page, "Salt");
  const allergens = section(page, "Allergens");
  await expect(allergens).toContainText("That does not prove");
  await expect(allergens).toContainText("always check the original label");
});

test("the form explains what is wrong", async ({ page }) => {
  await page.goto("/scan/type");
  const field = page.getByRole("textbox", { name: "Ingredient list" });
  const submit = page.getByRole("button", { name: "Explain these ingredients" });

  await submit.click();
  await expect(page.locator("#label-error")).toHaveText(
    "Type at least one ingredient.",
  );
  await expect(field).toBeFocused();

  await field.fill("a".repeat(5001));
  await submit.click();
  await expect(page.locator("#label-error")).toContainText("5,000 characters");
  await expect(page).toHaveURL(/\/scan\/type$/);
});

test("a failed request keeps the text and can be tried again", async ({ page }) => {
  await page.route("**/api/scan/explain", (route) => route.abort());
  await page.goto("/scan/type");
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

test("words typed before the page is ready are kept", async ({ page }) => {
  let release = () => {};
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js*", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("/scan/type", { waitUntil: "commit" });

  const submit = page.getByRole("button", { name: "Explain these ingredients" });
  await page.getByRole("textbox", { name: "Ingredient list" }).fill("Salt");
  await expect(submit).toBeDisabled();
  release();
  await submit.click();

  await expect(section(page, "The full list")).toContainText("Salt");
  await expect(page).toHaveURL(/\/scan\/result$/);
});

test("the form shows the saved list after a reload", async ({ page }) => {
  await explain(page, "Salt, Sugar");
  await page.goto("/scan/type");
  await expect(page.getByRole("textbox")).toHaveValue("Salt, Sugar");
});

test("very long words do not break the page", async ({ page }) => {
  await explain(page, `Sugar, ${"Longname".repeat(12)}, INS 330 (${"x".repeat(90)})`);
  await expectNoSidewaysScroll(page);

  await section(page, "Not enough information").getByRole("button").first().click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  const overflow = await sheet.evaluate(
    (element) => element.scrollWidth - element.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("'check another label' starts again with nothing filled in", async ({ page }) => {
  await explain(page, "Salt");
  await page.getByRole("button", { name: "Check another label" }).click();
  await expect(page).toHaveURL(/\/scan$/);
  await page.getByRole("link", { name: "Type the ingredients instead" }).click();
  await expect(page.getByRole("textbox")).toHaveValue("");
});
