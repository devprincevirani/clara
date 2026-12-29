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
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** Types a list, sends it and waits for the result. */
export async function explain(page: Page, text: string) {
  await page.goto("/scan");
  await page.getByRole("textbox", { name: "Ingredient list" }).fill(text);
  await page.getByRole("button", { name: "Explain these ingredients" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "What this label says" }),
  ).toBeVisible();
}

/** A titled part of the result page. */
export function section(page: Page, title: string) {
  return page
    .locator("section")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}
