import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function expectAccessible(page: Page) {
  // Halfway through a colour change, the contrast is not the real one.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity)
        .map(({ finished }) => finished),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** The title of the result says how many ingredients the label has. */
export const resultTitle = (page: Page) =>
  page.getByRole("heading", { level: 1, name: /\d+ ingredients?/ });

/** Types a list, sends it and waits for the result. */
export async function explain(page: Page, text: string) {
  await page.goto("/");
  await page.getByRole("button", { name: "Type the list" }).click();
  await page.getByRole("textbox", { name: "Ingredient list" }).fill(text);
  await page.getByRole("button", { name: "Explain these ingredients" }).click();
  await expect(resultTitle(page)).toBeVisible();
}

/** A titled part of the result page. */
export function section(page: Page, title: string) {
  return page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}

/** One ingredient in "Every ingredient". */
export function ingredient(page: Page, name: string | RegExp) {
  return section(page, "Every ingredient")
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name }) });
}

/** Every ingredient below each other, with its explanation. */
export async function showList(page: Page) {
  await page.getByRole("radio", { name: "List", exact: true }).check();
}

/** On a phone and a tablet a title opens its text. On a wide screen it is always there. */
export async function unfold(page: Page, title: string) {
  const button = page.getByRole("button", { name: title, exact: true });
  if (await button.isVisible()) await button.click();
}

/** The names in "Every ingredient", in the order of the page. */
export const ingredientNames = (page: Page) =>
  section(page, "Every ingredient").getByRole("listitem").getByRole("heading");
