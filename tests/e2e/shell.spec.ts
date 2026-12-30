import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { expectNoSidewaysScroll } from "./helpers";

for (const path of ["/", "/scan", "/scan/type", "/scan/check", "/scan/result", "/no-such-page"]) {
  test(`${path} fits the screen and is accessible`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoSidewaysScroll(page);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations).toEqual([]);
  });
}

test("the main button starts a scan", async ({ page }) => {
  await page.goto("/");
  const button = page.getByRole("link", { name: "Scan a label" });

  const box = await button.boundingBox();
  expect(box?.height).toBeGreaterThanOrEqual(56);

  await button.click();
  await expect(page).toHaveURL(/\/scan$/);
  await expect(
    page.getByRole("button", { name: "Choose a photo" }),
  ).toBeVisible();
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
