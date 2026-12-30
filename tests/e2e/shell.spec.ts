import { expect, test } from "@playwright/test";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";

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
  const example = page.getByRole("region", { name: "Tap a word to try it" });
  await expect(example).toContainText("It is not a real product.");
  // Something is explained before the first tap.
  await expect(example).toContainText("Lecithin made from soybeans.");

  await example.getByRole("button", { name: "INS 621" }).click();
  await expect(example).toContainText("Monosodium glutamate (MSG)");
  await expect(example.getByRole("link", { name: /^FSSAI/ })).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
  await expectAccessible(page);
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
