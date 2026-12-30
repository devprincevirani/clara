import { expect, test, type Page } from "@playwright/test";
import { sampleLabelPhoto } from "@/features/ai/sample-label-photo";
import {
  expectAccessible,
  expectNoSidewaysScroll,
  explain,
  ingredient,
  section,
} from "./helpers";

const photo = {
  name: "label.jpg",
  mimeType: "image/jpeg",
  buffer: Buffer.from(String(sampleLabelPhoto.data), "base64"),
};

async function choosePhoto(page: Page, file = photo, button = "Choose a photo") {
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: button }).click();
  await (await chooser).setFiles(file);
}

/** Drops or pastes a photo, as a person does on a computer. */
async function give(page: Page, how: "drop" | "paste") {
  await page.evaluate(
    ({ base64, how }) => {
      const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
      const data = new DataTransfer();
      data.items.add(new File([bytes], "label.jpg", { type: "image/jpeg" }));
      const options = { bubbles: true, cancelable: true };
      document.body.dispatchEvent(
        how === "drop"
          ? new DragEvent("drop", { ...options, dataTransfer: data })
          : new ClipboardEvent("paste", { ...options, clipboardData: data }),
      );
    },
    { base64: photo.buffer.toString("base64"), how },
  );
}

/** Answers in place of our server, for cases the pretend AI does not have. */
async function answerWith(page: Page, answer: object) {
  await page.route("**/api/scan/read", (route) => route.fulfill({ json: answer }));
}

const row = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const result = (page: Page) =>
  page.getByRole("heading", { level: 1, name: "What this label says" });

test("a photo becomes a result with one tap", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("It is sent to OpenAI to be read.")).toBeVisible();
  // Counts every real click, so a new step in between makes this test fail.
  await page.evaluate(() => {
    const counter = window as unknown as { taps: number };
    counter.taps = 0;
    addEventListener("click", (event) => event.isTrusted && counter.taps++, true);
  });

  // The main model is broken here on purpose, so the backup reads the photo.
  await choosePhoto(page);
  await expect(result(page)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { taps: number }).taps)).toBe(1);

  await expect(page.getByText("Compare it with the pack.")).toBeVisible();
  await expect(section(page, "The full list")).toContainText(
    "Refined wheat flour (maida) (62%), Sugar",
  );
  await expect(section(page, "Allergens")).toContainText("may contain: Nuts and peanuts");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  await page.getByRole("button", { name: "Make the photo larger" }).click();
  const viewer = page.getByRole("dialog", { name: "Your photo" });
  await expect(viewer.getByRole("img")).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();

  // Correct, remove and add, next to the photo.
  await page.getByRole("link", { name: "Fix the list" }).click();
  await expect(row(page, "Ingredient 11")).toHaveValue("Colour (INS 150d)");
  await expect(row(page, "Allergen line 2")).toHaveValue("May contain nuts");
  await expect(page.getByRole("img", { name: "Your photo" })).toBeVisible();
  await row(page, "Ingredient 2").fill("Jaggery");
  await page.getByRole("button", { name: "Remove Dextrose" }).click();
  await page.getByRole("button", { name: "Add an ingredient" }).click();
  await page.keyboard.type("Citric acid (INS 330)");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Show the result" }).click();

  const list = section(page, "The full list");
  await expect(list).toContainText("Refined wheat flour (maida) (62%), Jaggery");
  await expect(list).toContainText("Citric acid (INS 330)");
  await expect(list).not.toContainText("Dextrose");
  // Now a person has compared it.
  await expect(page.getByText("Compare it with the pack.")).toHaveCount(0);

  // After a reload the text is still there. The photo is gone: we never save it.
  await page.reload();
  await expect(list).toContainText("Jaggery");
  await expect(page.getByRole("button", { name: "Make the photo larger" })).toHaveCount(0);
});

for (const how of ["drop", "paste"] as const) {
  test(`a photo needs no click with '${how}'`, async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Choose a photo" })).toBeEnabled();
    await give(page, how);
    await expect(result(page)).toBeVisible();
  });
}

test("pasting text in the text box still works", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Type the list" }).click();
  const field = page.getByRole("textbox", { name: "Ingredient list" });
  const allowed = await field.evaluate((element) => {
    const data = new DataTransfer();
    data.setData("text/plain", "Salt");
    return element.dispatchEvent(
      new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: data }),
    );
  });
  expect(allowed).toBe(true);
});

test("the next label is one tap away", async ({ page }) => {
  await explain(page, "Salt");
  const again = page.getByRole("button", { name: "Scan another label" });
  await expect(again).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await choosePhoto(page, photo, "Scan another label");
  await expect(section(page, "The full list")).toContainText("Refined wheat flour");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("words that were hard to read are checked first", async ({ page }) => {
  await answerWith(page, {
    status: "read",
    text: "Sugar, Soya lecithin, [?], Salt",
    unclear: ["lecithin"],
    cutOff: true,
  });
  await page.goto("/");
  await choosePhoto(page);

  await expect(
    page.getByRole("heading", { level: 1, name: "Is this what the pack says?" }),
  ).toBeVisible();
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
  await page.getByRole("button", { name: "Show the result" }).click();
  await expect(section(page, "The full list")).toContainText("Contains soy, milk");
});

test("a missing allergen line is mentioned above the ingredients", async ({ page }) => {
  await answerWith(page, { status: "read", text: "Sugar, Salt", unclear: [], cutOff: false });
  await page.goto("/");
  await choosePhoto(page);
  await expect(section(page, "Allergens")).toContainText("If the pack has one, add it");
  await expect(ingredient(page, /^Sugar/)).toBeVisible();
});

for (const [status, message] of [
  ["unreadable", "Use more light and hold the phone closer."],
  ["noList", "We could not find an ingredient list in this photo."],
  ["unavailable", "You can type the list instead."],
] as const) {
  test(`explains what to do when the photo is '${status}'`, async ({ page }) => {
    await answerWith(page, { status });
    await page.goto("/");
    await choosePhoto(page);
    const screen = page.getByRole("dialog", { name: "Please try again" });
    await expect(screen.getByRole("alert")).toContainText(message);
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
    // The next try is one tap away, and so is typing.
    await expect(screen.getByRole("button", { name: "Choose a photo" })).toBeEnabled();
    await screen.getByRole("button", { name: "Type the list" }).click();
    await expect(page.getByRole("textbox", { name: "Ingredient list" })).toBeVisible();
  });
}

test("a file that is not a photo and a lost connection are explained", async ({ page }) => {
  await page.goto("/");
  await choosePhoto(page, { name: "x.jpg", mimeType: "image/jpeg", buffer: Buffer.from("no") });
  await expect(page.getByText("We could not open this file.")).toBeVisible();

  await page.route("**/api/scan/read", (route) => route.abort());
  await choosePhoto(page);
  await expect(page.getByText("Check your internet connection")).toBeVisible();
});

test("a shopper can cancel while the photo is read", async ({ page }) => {
  await page.route("**/api/scan/read", () => {});
  await page.goto("/");
  await choosePhoto(page);
  const screen = page.getByRole("dialog", { name: "Reading the label" });
  await expect(screen.getByRole("img", { name: "Your photo" })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await screen.getByRole("button", { name: "Cancel" }).click();
  await expect(screen).toBeHidden();
  await expect(page.getByRole("button", { name: "Choose a photo" })).toBeFocused();
});

test("a phone can open its camera at once", async ({ page }) => {
  await page.goto("/");
  const touch = await page.evaluate(() => matchMedia("(pointer: coarse)").matches);
  test.skip(!touch, "No touch screen here.");
  await expect(page.getByRole("button", { name: "Take a photo" })).toBeVisible();
});

test("the server accepts only small JPEG photos", async ({ request }) => {
  const send = (data: Buffer, type = "image/jpeg") =>
    request.post("/api/scan/read", { data, headers: { "Content-Type": type } });
  expect((await send(photo.buffer, "image/png")).status()).toBe(415);
  expect((await send(Buffer.from("not a photo"))).status()).toBe(415);
  expect((await send(Buffer.alloc(4_100_000, 0xff))).status()).toBe(413);
});
