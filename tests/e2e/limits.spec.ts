import { expect, test, type Browser } from "@playwright/test";
import { sampleLabelPhoto } from "@/features/ai/sample-label-photo";
import { savePhotoLimits } from "@/features/scan/photo-limit";
import { connectToTestDatabase } from "../db/test-database";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";
import { admin } from "./staff-accounts";

// These tests change the limits of the whole site, so they run after all others
// and one after the other.
test.describe.configure({ mode: "serial" });

const db = connectToTestDatabase();
test.beforeEach(async () => {
  await db.attemptCount.deleteMany();
  await db.photoReading.deleteMany();
  await savePhotoLimits(db, { photosPerVisitor: 2, photosPerDay: 5 });
});
test.afterAll(async () => {
  await db.attemptCount.deleteMany();
  await db.appSettings.deleteMany();
  await db.$disconnect();
});

const photo = {
  name: "label.jpg",
  mimeType: "image/jpeg",
  buffer: Buffer.from(String(sampleLabelPhoto.data), "base64"),
};

/** A new visitor. Each one has cookies of their own. */
async function newVisitor(browser: Browser, address: string) {
  const { request } = await browser.newContext({
    extraHTTPHeaders: { "x-forwarded-for": address },
  });
  return async () => {
    const response = await request.post("/api/scan/read", {
      data: photo.buffer,
      headers: { "Content-Type": "image/jpeg" },
    });
    return ((await response.json()) as { status: string }).status;
  };
}

test("each visitor and the whole site have a limit", async ({ browser }) => {
  const anna = await newVisitor(browser, "198.51.100.1");
  expect([await anna(), await anna(), await anna()]).toEqual(["read", "read", "visitorLimit"]);
  const ben = await newVisitor(browser, "198.51.100.1");
  expect([await ben(), await ben()]).toEqual(["read", "read"]);
  const cleo = await newVisitor(browser, "198.51.100.2");
  expect([await cleo(), await cleo()]).toEqual(["read", "unavailable"]);

  // Every call is in the list, and nothing of what the label says.
  await expect.poll(() => db.photoReading.count({ where: { result: "READ" } })).toBe(5);
  expect(await db.photoReading.count({ where: { attempt: 1, result: "FAILED" } })).toBe(5);
  const saved = JSON.stringify(await db.photoReading.findMany());
  expect(saved).toContain('"inputTokens":1200');
  expect(saved).not.toMatch(/sugar|flour|198\.51/i);
});

test("a visitor at the limit can still type", async ({ page }) => {
  await savePhotoLimits(db, { photosPerVisitor: 1, photosPerDay: 5 });
  await page.goto("/");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a photo" }).click();
  await (await chooser).setFiles(photo);
  await expect(page.getByRole("heading", { level: 1, name: /ingredients/ })).toBeVisible();

  const again = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Scan another label" }).click();
  await (await again).setFiles(photo);
  const screen = page.getByRole("dialog", { name: "No more photos today" });
  await expect(screen.getByRole("alert")).toContainText("You have sent 1 photo today.");
  await expect(screen.getByRole("button", { name: "Choose a photo" })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await screen.getByRole("button", { name: "Type the list" }).click();
  await page.getByRole("textbox", { name: "Ingredient list" }).fill("Salt");
  await page.getByRole("button", { name: "Explain these ingredients" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "1 ingredient" })).toBeVisible();
});

test("an admin changes the limits and sees what they do", async ({ page, browser }) => {
  const visitor = await newVisitor(browser, "198.51.100.3");
  await visitor();
  await page.request.post("/api/auth/sign-in/email", {
    data: { email: admin.email, password: admin.password },
  });
  await page.goto("/admin/usage");
  await expect(page.getByText("1 of 5")).toBeVisible();

  // A mistake is explained, and the text stays.
  await page.getByRole("heading", { name: "Limits for one day" }).click();
  const site = page.getByLabel("Photos for the whole site");
  const save = page.getByRole("button", { name: "Save the limits" });
  await site.fill("many");
  await save.click();
  await expect(site).toHaveAccessibleDescription(/Type a whole number from 0/);
  await expect(site).toHaveValue("many");
  await expectAccessible(page);

  await site.fill("1");
  await save.click();
  await expect(page.getByText("Saved. The new limits count from now on.")).toBeVisible();
  await expect(page.getByText("1 of 1")).toBeVisible();
  await expect(page.getByText("The limit is reached.")).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // Now shoppers see no photo button, and can type.
  await page.goto("/");
  await expect(page.getByText("Photo reading is not available right now.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose a photo" })).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Ingredient list" })).toBeVisible();
  await expectAccessible(page);
});

test("the price that an admin types counts from the next photo on", async ({ page, browser }) => {
  await page.request.post("/api/auth/sign-in/email", {
    data: { email: admin.email, password: admin.password },
  });
  await page.goto("/admin/usage");
  const model = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "reads-well" }) });
  await model.getByRole("heading", { name: /^Price in US dollars/ }).click();
  await model.getByLabel("Going in ($)").fill("1000");
  await model.getByLabel("Coming out ($)").fill("5000");
  await model.getByRole("button", { name: "Save the price" }).click();
  await expect(model.getByText("Saved.")).toBeVisible();

  const visitor = await newVisitor(browser, "198.51.100.4");
  await visitor();
  // 1,200 tokens in and 60 out: 1.2 + 0.3 dollars.
  await expect.poll(async () => (await db.photoReading.findFirst({ where: { result: "READ" } }))?.cost).toBeCloseTo(1.5);
  await page.reload();
  await expect(model).toContainText("$1.50");
});
