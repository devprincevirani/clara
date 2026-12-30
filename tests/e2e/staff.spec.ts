import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";
import { admin, reviewer, signUpCode } from "./staff-accounts";

/** Attempts are counted for each address, so every test gets its own. */
test.use({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});

async function typeLogin(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

/** Signs in without the form, for tests about other screens. */
async function signIn(page: Page, { email, password }: typeof admin | typeof reviewer) {
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email, password },
  });
  expect(response.ok()).toBe(true);
}

test("staff pages are closed without a login", async ({ page }) => {
  for (const path of ["/admin", "/admin/ai", "/admin/ai/new", `/admin/ai/${randomUUID()}`]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  const models = await page.request.get(`/api/admin/ai/platforms/${randomUUID()}/models`);
  expect(models.status()).toBe(403);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test("the login library's own sign-up is closed", async ({ page }) => {
  const response = await page.request.post("/api/auth/sign-up/email", {
    data: { name: "X", email: "x@clara.example", password: "a long password", role: "ADMIN" },
  });
  expect(response.status()).toBe(404);
});

async function typeSignUp(page: Page, email: string, code: string) {
  await page.getByLabel("Name").fill("New Person");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("a long new password");
  await page.getByLabel("Sign-up code").fill(code);
  await page.getByRole("button", { name: "Create the account" }).click();
}

test("somebody with the sign-up code makes an account and signs in", async ({ page }) => {
  const email = `new-${randomUUID()}@clara.example`;
  await page.goto("/admin/login");
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page.getByRole("radio", { name: "Admin" })).toBeChecked();
  await page.getByRole("radio", { name: "Reviewer" }).check();
  await expectNoSidewaysScroll(page);

  await typeSignUp(page, email, "not the right code");
  await expect(page.getByText("This sign-up code is not correct.")).toBeVisible();
  await expectAccessible(page);
  // The text stays, the secrets do not.
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await expect(page.getByRole("radio", { name: "Reviewer" })).toBeChecked();
  await expect(page.getByLabel("Password")).toHaveValue("");
  await expect(page.getByLabel("Sign-up code")).toHaveValue("");

  await typeSignUp(page, email, signUpCode);
  await expect(page.getByText("The account for New Person is ready.")).toBeVisible();
  expect(page.url()).toMatch(/\/admin\/sign-up$/);

  await page.getByRole("link", { name: "Go to the staff area" }).click();
  await typeLogin(page, email, "a long new password");
  await expect(page.getByRole("heading", { name: "Hello New Person" })).toBeVisible();
});

test("sign-up cannot take over an existing account", async ({ page }) => {
  await page.goto("/admin/sign-up");
  await typeSignUp(page, admin.email.toUpperCase(), signUpCode);
  await expect(page.getByText("There is already an account with this email.")).toBeVisible();
  await signIn(page, admin);
});

test("the sign-up form names every missing answer", async ({ page }) => {
  await page.goto("/admin/sign-up");
  await page.getByRole("button", { name: "Create the account" }).click();
  for (const text of [
    "Type a name.",
    "Type a valid email.",
    "Use 12 to 128 characters.",
    "Type the sign-up code.",
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
});

test("an admin signs in and out", async ({ page }) => {
  await page.goto("/admin/login");
  await typeLogin(page, admin.email, "not the password");
  await expect(page.getByText("The email or the password is not correct.")).toBeVisible();
  await expectAccessible(page);

  await typeLogin(page, admin.email, admin.password);
  await expect(page.getByRole("heading", { level: 1, name: "AI settings" })).toBeVisible();
  expect(page.url()).not.toContain("password");

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin/ai");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("guessing passwords is stopped", async ({ page }) => {
  await page.goto("/admin/login");
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await page.request.post("/api/auth/sign-in/email", {
      data: { email: admin.email, password: `guess number ${attempt}` },
    });
    expect(response.status()).toBe(401);
  }
  // Even the right password has to wait now.
  await typeLogin(page, admin.email, admin.password);
  await expect(page.getByText("Too many attempts.")).toBeVisible();
});

test("a reviewer cannot open the AI settings", async ({ page }) => {
  await signIn(page, reviewer);
  await page.goto("/admin/ai");
  await expect(page.getByRole("heading", { name: `Hello ${reviewer.name}` })).toBeVisible();
  await expect(page.getByRole("link", { name: "AI settings" })).toHaveCount(0);
  const models = await page.request.get(`/api/admin/ai/platforms/${randomUUID()}/models`);
  expect(models.status()).toBe(403);
});

test("an admin adds, tests, uses and removes a platform", async ({ page }) => {
  const name = `Platform ${randomUUID().slice(0, 8)}`;
  const key = `pretend-key-${randomUUID()}`;
  const wrongKey = `wrong-key-${randomUUID()}`;

  // Nothing that reaches the browser may contain a key.
  const answers: Promise<string>[] = [];
  page.on("response", (response) => answers.push(response.text().catch(() => "")));

  await signIn(page, admin);
  await page.goto("/admin/ai");
  await expectAccessible(page);
  await page.getByRole("link", { name: "Add a platform" }).click();
  await page.getByRole("radio", { name: "OpenAI" }).check();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("API key").fill(key);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Save and choose a model" }).click();

  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText(`Key ending in ${key.slice(-4)}`)).toBeVisible();
  await expect(page.getByText("2 models found.")).toBeVisible();

  // A model that makes a mistake cannot be used.
  const card = (model: string) =>
    page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: model }) });
  await page.getByLabel("Model name").fill("reads-badly");
  await page.getByRole("button", { name: "Add and test" }).click();
  await expect(card("reads-badly")).toContainText("It missed: INS 322");
  await expect(card("reads-badly").getByRole("button", { name: "Use for photos" })).toHaveCount(0);

  await page.getByLabel("Model name").fill("reads-well");
  await page.getByRole("button", { name: "Add and test" }).click();
  await expect(card("reads-well")).toContainText("1,200 tokens in, 60 tokens out");
  await card("reads-well").getByRole("button", { name: "Use for photos" }).click();
  await expect(card("reads-well")).toContainText("Reads photos");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // A wrong new key does not replace the one that works.
  await page.getByText("Change the key").click();
  await page.getByLabel("New API key").fill(wrongKey);
  await page.getByRole("button", { name: "Test and save" }).click();
  await expect(page.getByText("so the old key stays")).toBeVisible();
  await expect(page.getByText(`Key ending in ${key.slice(-4)}`)).toBeVisible();

  await page.goto("/admin/ai");
  const inUse = page.getByRole("listitem").filter({ hasText: "reads-well" }).filter({ hasText: name });
  await expect(inUse).toBeVisible();

  await page.getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Remove the platform" }).click();
  const question = page.getByRole("alertdialog");
  await expect(question).toContainText(`Remove ${name}?`);
  await expectAccessible(page);
  await question.getByRole("button", { name: "Remove the platform" }).click();
  await expect(page).toHaveURL(/\/admin\/ai$/);
  await expect(page.getByText(name)).toHaveCount(0);

  const everything = (await Promise.all(answers)).join("\n");
  expect(everything).toContain(name);
  expect(everything).not.toContain(key);
  expect(everything).not.toContain(wrongKey);
});

test("an unknown staff page offers a way back", async ({ page }) => {
  await signIn(page, admin);
  for (const path of ["/admin/no-such-page", `/admin/ai/${randomUUID()}`]) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Go to the staff area" })).toBeVisible();
  }
  await expectAccessible(page);
});

test("the platform form explains what is wrong and keeps the text", async ({ page }) => {
  await signIn(page, admin);
  await page.goto("/admin/ai/new");
  await page.getByRole("radio", { name: "Another platform" }).check();
  await page.getByLabel("Web address").fill("https://192.168.1.1/v1");
  await page.getByLabel("Name").fill("Home server");
  await page.getByRole("button", { name: "Save and choose a model" }).click();

  await expect(page.getByText("Use a public address that starts with https://.")).toBeVisible();
  await expect(page.getByText("Paste the whole API key.")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Another platform" })).toBeChecked();
  await expect(page.getByLabel("Web address")).toHaveValue("https://192.168.1.1/v1");
  await expect(page.getByLabel("Name")).toHaveValue("Home server");
  await expectAccessible(page);
});

test("shoppers do not download the staff texts", async ({ page }) => {
  await page.goto("/");
  expect(await page.content()).not.toContain("Staff sign in");
});
