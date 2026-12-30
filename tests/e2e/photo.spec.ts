import { expect, test, type Page } from "@playwright/test";
import { sampleLabelPhoto } from "@/features/ai/sample-label-photo";
import { expectAccessible, expectNoSidewaysScroll, section } from "./helpers";

const photo = {
  name: "label.jpg",
  mimeType: "image/jpeg",
  buffer: Buffer.from(String(sampleLabelPhoto.data), "base64"),
};

async function choosePhoto(page: Page, file = photo) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a photo" }).click();
  await (await chooser).setFiles(file);
}

/** Answers in place of our server, for cases the pretend AI does not have. */
async function answerWith(page: Page, answer: object) {
  await page.route("**/api/scan/read", (route) => route.fulfill({ json: answer }));
}

const row = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });

test("a photo becomes a checked list and then a result", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Scan a label" }).click();
  await expect(page.getByText("It is sent to OpenAI to be read.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // The main model is broken here on purpose, so the backup reads the photo.
  await choosePhoto(page);
  await expect(page.getByRole("heading", { name: "Is this what the pack says?" })).toBeVisible();
  await expect(row(page, "Ingredient 1")).toHaveValue("Refined wheat flour (maida) (62%)");
  await expect(row(page, "Ingredient 11")).toHaveValue("Colour (INS 150d)");
  await expect(row(page, "Allergen line 2")).toHaveValue("May contain nuts");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("button", { name: "Make the photo larger" }).click();
  const viewer = page.getByRole("dialog", { name: "Your photo" });
  await expect(viewer.getByRole("img")).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();

  // Correct, remove and add, then explain.
  await row(page, "Ingredient 2").fill("Jaggery");
  await page.getByRole("button", { name: "Remove Dextrose" }).click();
  await page.getByRole("button", { name: "Add an ingredient" }).click();
  await page.keyboard.type("Citric acid (INS 330)");
  await page.getByRole("button", { name: "Explain these ingredients" }).click();

  const list = section(page, "The full list");
  await expect(list).toContainText("Refined wheat flour (maida) (62%), Jaggery");
  await expect(list).toContainText("Citric acid (INS 330)");
  await expect(list).not.toContainText("Dextrose");
  await expect(section(page, "Allergens")).toContainText("may contain: Nuts and peanuts");

  // The way back leads to the photo, with the corrections in place.
  await page.getByRole("link", { name: "Change the text" }).click();
  await expect(row(page, "Ingredient 2")).toHaveValue("Jaggery");
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible();

  // After a reload the text is still there. The photo is gone: we never save it.
  await page.reload();
  await expect(row(page, "Ingredient 2")).toHaveValue("Jaggery");
  await expect(page.getByRole("img", { name: "Your photo" })).toHaveCount(0);
});

test("words that were hard to read are marked", async ({ page }) => {
  await answerWith(page, {
    status: "read",
    text: "Sugar, Soya lecithin, [?], Salt",
    unclear: ["lecithin"],
    cutOff: true,
  });
  await page.goto("/scan");
  await choosePhoto(page);

  await expect(page.getByText("Part of the list seems to be missing")).toBeVisible();
  await expect(page.getByText("We did not see a line such as")).toBeVisible();
  await expect(row(page, "Ingredient 1")).not.toHaveAccessibleDescription(/hard to read/);
  await expect(row(page, "Ingredient 2")).toHaveAccessibleDescription(/hard to read/);
  await expect(row(page, "Ingredient 3")).toHaveAccessibleDescription(/hard to read/);
  await expectAccessible(page);

  // Correcting a row removes the mark.
  await row(page, "Ingredient 3").fill("Milk solids");
  await expect(row(page, "Ingredient 3")).not.toHaveAccessibleDescription(/hard to read/);
  await page.getByRole("button", { name: "Add an allergen line" }).click();
  await page.keyboard.type("soy, milk");
  await page.getByRole("button", { name: "Explain these ingredients" }).click();
  await expect(section(page, "The full list")).toContainText("Contains soy, milk");
});

for (const [status, message] of [
  ["unreadable", "Use more light and hold the phone closer."],
  ["noList", "We could not find an ingredient list in this photo."],
  ["unavailable", "You can type the ingredients instead."],
] as const) {
  test(`explains what to do when the photo is '${status}'`, async ({ page }) => {
    await answerWith(page, { status });
    await page.goto("/scan");
    await choosePhoto(page);
    const alert = page.getByRole("alert").filter({ hasText: message });
    await expect(alert).toBeVisible();
    await expect(alert).toBeFocused();
    await expectAccessible(page);
    // The next try is one tap away.
    await expect(page.getByRole("button", { name: "Choose a photo" })).toBeEnabled();
    await page.getByRole("link", { name: "Type the ingredients instead" }).click();
    await expect(page.getByRole("textbox", { name: "Ingredient list" })).toBeVisible();
  });
}

test("a file that is not a photo and a lost connection are explained", async ({ page }) => {
  await page.goto("/scan");
  await choosePhoto(page, { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("no") });
  await expect(page.getByText("We could not open this file.")).toBeVisible();

  await page.route("**/api/scan/read", (route) => route.abort());
  await choosePhoto(page);
  await expect(page.getByText("Check your internet connection")).toBeVisible();
});

test("a shopper can cancel while the photo is read", async ({ page }) => {
  await page.route("**/api/scan/read", () => {});
  await page.goto("/scan");
  await choosePhoto(page);
  await expect(page.getByRole("heading", { name: "Reading the label" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("button", { name: "Choose a photo" })).toBeVisible();
  await expect(page).toHaveURL(/\/scan$/);
});

test("a phone can open its camera at once", async ({ page, hasTouch, isMobile }) => {
  await page.goto("/scan");
  const pointer = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  test.skip(!pointer, `No touch screen here (touch ${hasTouch}, mobile ${isMobile}).`);
  await expect(page.getByRole("button", { name: "Take a photo" })).toBeVisible();
});

test("the server accepts only small JPEG photos", async ({ request }) => {
  const send = (data: Buffer, type = "image/jpeg") =>
    request.post("/api/scan/read", { data, headers: { "Content-Type": type } });
  expect((await send(photo.buffer, "image/png")).status()).toBe(415);
  expect((await send(Buffer.from("not a photo"))).status()).toBe(415);
  expect((await send(Buffer.alloc(4_100_000, 0xff))).status()).toBe(413);
});

test("the check screen without a photo shows the way to start", async ({ page }) => {
  await page.goto("/scan/check");
  await page.getByRole("link", { name: "Scan a label" }).click();
  await expect(page).toHaveURL(/\/scan$/);
});
