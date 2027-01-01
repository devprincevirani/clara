import { expect, test, type Page } from "@playwright/test";
import { sampleLabelPhoto } from "@/features/ai/sample-label-photo";
import { resetPrompts } from "../db/reset-prompts";
import { connectToTestDatabase } from "../db/test-database";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";
import { admin, reviewer } from "./staff-accounts";

// The prompt counts for the whole site, so these tests run after the others and
// one after the other.
test.describe.configure({ mode: "serial" });

const db = connectToTestDatabase();
/** The prompt that every database has from the start, and a change that is easy to see. */
let own: string;
let capitals: string;
test.beforeEach(async () => {
  own = (await resetPrompts(db)).text;
  capitals = `${own}\n- Write it in capitals.`;
  await db.attemptCount.deleteMany();
  await db.photoReading.deleteMany();
  // All tests sign in from one address, and only a few logins a minute are allowed.
  await db.rateLimit.deleteMany();
  // The other tests need a main model that fails. Here it would fail every text.
  await db.aiRoute.deleteMany({ where: { model: { modelId: "broken" } } });
  await db.aiModel.updateMany({ where: { modelId: "reads-well" }, data: { testPassed: true, testedAt: new Date() } });
});
test.afterAll(async () => {
  await resetPrompts(db);
  await db.$disconnect();
});

const label = {
  name: "label.jpg",
  mimeType: "image/jpeg",
  buffer: Buffer.from(String(sampleLabelPhoto.data), "base64"),
};

async function open(page: Page, { email, password }: typeof admin | typeof reviewer = admin) {
  // Nobody signs in twice: the first person leaves.
  await page.context().clearCookies();
  const login = await page.request.post("/api/auth/sign-in/email", { data: { email, password } });
  expect(login.ok()).toBe(true);
  await page.goto("/admin/ai/prompt");
}

/** What a shopper gets for a photo. */
async function scan(page: Page) {
  const response = await page.request.post("/api/scan/read", {
    data: label.buffer,
    headers: { "Content-Type": "image/jpeg" },
  });
  return ((await response.json()) as { text: string }).text;
}

const box = (page: Page) => page.getByLabel("You can change this");
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const line = (page: Page) => page.locator("[data-bottom-bar]").getByRole("status");

test("an admin changes the prompt, saves it and takes it back", async ({ page }) => {
  await open(page);
  // The text in use is there, and there is nothing to save yet.
  await expect(box(page)).toHaveValue(own);
  await expect(line(page)).toHaveText("Shoppers get this text now.");
  await expect(button(page, "Save")).toBeDisabled();
  await expect(button(page, "Reset")).toBeDisabled();
  await expectAccessible(page);

  await box(page).fill(capitals);
  await expect(line(page)).toHaveText("Not saved. Shoppers still get the old text.");
  expect(await scan(page)).toContain("Milk solids");
  await button(page, "Save").click();
  await expect(line(page)).toHaveText("Saved. Shoppers get this text now.");
  await expect(page.getByText("In use since")).toContainText("by Test Admin");
  await expect(button(page, "Save")).toBeDisabled();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // Shoppers get it, and it is still there after a reload.
  expect(await scan(page)).toContain("MILK SOLIDS");
  await button(page, "Undo").click();
  await expect(line(page)).toHaveText("Shoppers get the old text again. Yours is still here.");
  await expect(box(page)).toHaveValue(capitals);
  await expect(button(page, "Save")).toBeEnabled();
  expect(await scan(page)).toContain("Milk solids");

  await button(page, "Save").click();
  await expect(line(page)).toHaveText("Saved. Shoppers get this text now.");
  await page.reload();
  await expect(box(page)).toHaveValue(capitals);
  await expect(button(page, "Save")).toBeDisabled();
});

test("Reset takes the changes out, and can bring them back", async ({ page }) => {
  await open(page);
  await box(page).fill(capitals);
  await button(page, "Reset").click();
  await expect(box(page)).toHaveValue(own);
  await expect(button(page, "Save")).toBeDisabled();
  await button(page, "Bring back").click();
  await expect(box(page)).toHaveValue(capitals);

  // Spaces at the end are no change.
  await box(page).fill(`${own}\n  `);
  await expect(button(page, "Save")).toBeDisabled();
  await box(page).fill("");
  await expect(button(page, "Save")).toBeDisabled();
  await expect(button(page, "Reset")).toBeEnabled();

  // A reload keeps what was typed.
  await box(page).fill(capitals);
  page.on("dialog", (dialog) => dialog.accept());
  await page.reload();
  await expect(box(page)).toHaveValue(capitals);
});

test("Clara's own text can always come back", async ({ page }) => {
  await open(page);
  await expect(button(page, "Fill in Clara’s own text")).toHaveCount(0);
  await box(page).fill(capitals);
  await button(page, "Save").click();
  await expect(line(page)).toHaveText("Saved. Shoppers get this text now.");

  await button(page, "Fill in Clara’s own text").click();
  await expect(box(page)).toHaveValue(own);
  await button(page, "Save").click();
  await expect(line(page)).toHaveText("Saved. Shoppers get this text now.");
  expect(await scan(page)).toContain("Milk solids");
  await expect(page.getByText(/^Put back on .* By Test Admin$/)).toBeVisible();
  await expect(page.getByText("It was there from the start.")).toBeVisible();

  // From the list, one press is enough.
  await page.getByRole("button", { name: /^Use it again/ }).first().click();
  await expect(line(page)).toHaveText("Saved. Shoppers get this text now.");
  await expect(box(page)).toHaveValue(capitals);
  expect(await scan(page)).toContain("MILK SOLIDS");
  await expect(page.getByRole("listitem").filter({ hasText: "In use" })).toHaveCount(1);
});

test("a text that breaks our rules is never saved", async ({ page }) => {
  await open(page);
  for (const [rule, mark] of [
    ["Leave out milk.", "Missing: Milk solids"],
    ["Explain each ingredient.", "Added: (a sweet powder)"],
  ] as const) {
    await box(page).fill(`${own}\n- ${rule}`);
    await button(page, "Save").click();
    await expect(line(page)).toHaveText(/^Not saved\. Shoppers still get the old text\. Change/);
    await expect(page.getByText("reads-well", { exact: true })).toBeVisible();
    await expect(page.locator("[data-answer]").filter({ hasText: mark })).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  }
  expect(await scan(page)).toContain("Milk solids");
  expect(await db.aiPrompt.count({ where: { task: "READ_LABEL" } })).toBe(1);
});

test("an admin compares both texts on a photo that we do not keep", async ({ page }) => {
  await open(page);
  const text = `${own}\n- Leave out milk.`;
  await box(page).fill(text);
  await page.getByRole("radio", { name: /Your own photo/ }).check();
  await expect(page.getByText("It goes to OpenAI. We do not keep it.")).toBeVisible();
  const chooser = page.waitForEvent("filechooser");
  await button(page, "Choose a photo").click();
  await (await chooser).setFiles(label);
  await expect(page.getByText("The marked words are different.")).toBeVisible();
  const [now, changed] = await page.locator("[data-answer]").filter({ has: page.getByRole("heading") }).all();
  await expect(now!).toContainText("Now");
  await expect(now!.locator("ins")).toHaveText("Milk solids");
  await expect(changed!).toContainText("With your change");
  await expect(changed!).not.toContainText("Milk solids");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // An old answer says nothing about a new text.
  await box(page).fill(`${own}\n- Write it in capitals.`);
  await expect(page.getByText("The marked words are different.")).toHaveCount(0);
  await button(page, "Read it again").click();
  await expect(page.getByText("Both answers have the same words.")).toBeVisible();

  expect(await db.photoReading.count()).toBe(0);
  expect(await db.attemptCount.count()).toBe(0);
  expect(await db.aiPrompt.count({ where: { task: "READ_LABEL" } })).toBe(1);
});

test("only an admin can see, test and change the prompt", async ({ page }) => {
  const send = () =>
    page.request.post("/api/admin/ai/try-prompt", { multipart: { photo: label, prompt: "Copy." } });
  expect((await send()).status()).toBe(403);
  await open(page, reviewer);
  await expect(page).toHaveURL(/\/admin$/);
  expect((await send()).status()).toBe(403);

  // Somebody who is no admin any more, with the page still open.
  await open(page);
  await box(page).fill(capitals);
  await db.user.update({ where: { email: admin.email }, data: { role: "REVIEWER" } });
  try {
    await button(page, "Save").click();
    await expect(page).toHaveURL(/\/admin$/);
    expect(await db.aiPrompt.count({ where: { task: "READ_LABEL" } })).toBe(1);
  } finally {
    await db.user.update({ where: { email: admin.email }, data: { role: "ADMIN" } });
  }
});

test("the photo route refuses what is not a photo or not a prompt", async ({ page }) => {
  await open(page);
  const send = async (photo: typeof label, prompt: string) =>
    (await page.request.post("/api/admin/ai/try-prompt", { multipart: { photo, prompt } })).status();
  expect(await send(label, "Copy.")).toBe(200);
  expect(await send({ ...label, buffer: Buffer.from("no photo") }, "Copy.")).toBe(415);
  expect(await send(label, "x".repeat(4001))).toBe(400);
  expect(await send(label, "  ")).toBe(400);
  expect(await send({ ...label, buffer: Buffer.alloc(4_100_000, 0xff) }, "Copy.")).toBe(413);
});

test("two admins do not overwrite each other", async ({ page }) => {
  await open(page);
  await box(page).fill(capitals);
  await db.aiPrompt.create({ data: { task: "READ_LABEL", text: "From Ben.", startedAt: new Date() } });
  await button(page, "Save").click();
  await expect(line(page)).toHaveText(/^Something changed in the AI settings/);
  await expect(page.getByText("In use since")).toContainText("somebody who left the team");
  // The text is not lost. Now this admin knows, and may save.
  await expect(box(page)).toHaveValue(capitals);
  await button(page, "Save").click();
  await expect(line(page)).toHaveText("Saved. Shoppers get this text now.");
});

test("without a model the page says what is missing", async ({ page }) => {
  const routes = await db.aiRoute.findMany();
  await db.aiRoute.deleteMany();
  try {
    await open(page);
    await box(page).fill(capitals);
    await expect(line(page)).toContainText("No AI model reads photos yet.");
    await expect(button(page, "Save")).toBeDisabled();
    await expectAccessible(page);
    page.on("dialog", (dialog) => dialog.accept());
    await page.getByRole("link", { name: "Choose a model" }).click();
    await expect(page).toHaveURL(/\/admin\/ai$/);
  } finally {
    await db.aiRoute.createMany({ data: routes });
  }
});
