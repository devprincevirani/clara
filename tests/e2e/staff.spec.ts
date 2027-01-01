import { randomInt, randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";
import { sendUnknown } from "./send-unknown";
import { admin, reviewer, signUpCode } from "./staff-accounts";

/** Attempts are counted for each address, so every test gets its own. */
test.use({
  extraHTTPHeaders: async ({}, provide) => {
    const part = () => randomInt(1, 255);
    await provide({ "x-forwarded-for": `10.${part()}.${part()}.${part()}` });
  },
});

/** For words that no other test uses. A number could be read as an additive. */
const randomLetters = () =>
  Array.from({ length: 9 }, () => String.fromCharCode(97 + randomInt(26))).join("");

/** Not the button beside it, which is called "Show password". */
const passwordField = (page: Page) => page.getByLabel("Password", { exact: true });

async function typeLogin(page: Page, email: string, password: string) {
  await page.getByLabel("Email").fill(email);
  await passwordField(page).fill(password);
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
  await page.getByRole("radio", { name: "Reviewer" }).check();
  await passwordField(page).fill("a long new password");
  await page.getByLabel("Sign-up code").fill(code);
  await page.getByRole("button", { name: "Create the account" }).click();
}

test("somebody with the sign-up code makes an account and signs in", async ({ page }) => {
  const email = `new-${randomUUID()}@clara.example`;
  await page.goto("/admin/login");
  await page.getByRole("link", { name: "Create an account" }).click();
  // Nobody gets the rights of an admin by accident.
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(page.getByText("0 of 5 done")).toBeVisible();
  await expectNoSidewaysScroll(page);

  await typeSignUp(page, email, "not the right code");
  await expect(page.getByText("This sign-up code is not correct.")).toBeVisible();
  await expectAccessible(page);
  // The text stays, the secrets do not.
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await expect(page.getByRole("radio", { name: "Reviewer" })).toBeChecked();
  await expect(passwordField(page)).toHaveValue("");
  await expect(page.getByLabel("Sign-up code")).toHaveValue("");
  await expect(page.getByText("3 of 5 done")).toBeVisible();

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
    "Choose a role.",
    "Use 12 to 128 characters.",
    "Type the sign-up code.",
  ]) {
    await expect(page.getByText(text)).toBeVisible();
  }
  await expect(page.getByLabel("Name")).toBeFocused();
  await expectAccessible(page);
});

test("an admin signs in and out", async ({ page }) => {
  await page.goto("/admin/login");
  await typeLogin(page, admin.email, "not the password");
  await expect(page.getByText("The email or the password is not correct.")).toBeVisible();
  await expectAccessible(page);

  await passwordField(page).fill("typed to look at");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(passwordField(page)).toHaveAttribute("type", "text");

  await typeLogin(page, admin.email, admin.password);
  await expect(page.getByRole("heading", { level: 1, name: `Hello ${admin.name}` })).toBeVisible();
  expect(page.url()).not.toContain("password");

  // Who is signed in, and the way out, stand behind one button.
  await page.getByRole("button", { name: "Account" }).click();
  const account = page.getByRole("dialog", { name: "Account" });
  await expect(account).toContainText(admin.name);
  await account.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin/ai");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("somebody who is signed in does not see the login page", async ({ page }) => {
  await signIn(page, reviewer);
  await page.goto("/admin/login");
  await expect(page).toHaveURL(/\/admin$/);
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

test("the start page shows every record and who reads photos", async ({ page }) => {
  // So there is at least one word that Clara does not know.
  await sendUnknown(page, `Testword ${randomLetters()}`);
  await signIn(page, admin);
  await page.goto("/admin");
  await expect(page.getByText(/^\d+ of \d+ ingredients checked by a person$/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /\d+ words? Clara did not know$/ })).toBeVisible();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // On a phone the AI has its own place in the bar, so here it comes last.
  const ai = page.getByRole("heading", { name: "broken reads photos" });
  const wall = page.getByRole("region", { name: "Ingredient records" });
  await expect(page.getByRole("link", { name: "Open AI settings" })).toBeVisible();
  await expect(ai).toBeVisible();
  if (page.viewportSize()!.width < 768) {
    const [aiPlace, wallPlace] = await Promise.all([ai.boundingBox(), wall.boundingBox()]);
    expect(aiPlace!.y).toBeGreaterThan(wallPlace!.y);
  }

  // A phone shows only the first tiles of a long wall.
  const showAll = wall.getByRole("button", { name: /^Show all \d+ records$/ });
  if (await showAll.isVisible()) await showAll.click();
  const tiles = wall.getByRole("listitem");
  const all = await tiles.count();
  await expect(wall.getByRole("button", { name: `All ${all}` })).toHaveAttribute("aria-pressed", "true");
  const withAllergen = wall.getByRole("button", { name: /^With an allergen/ });
  await withAllergen.click();
  await expect(withAllergen).toHaveAttribute("aria-pressed", "true");
  await expect(withAllergen).toHaveText(`With an allergen ${await tiles.count()}`);
  expect(await tiles.count()).toBeLessThan(all);

  // A tile says what it is, and one tap opens the record.
  const tile = wall.getByRole("link", { name: /Milk solids.*Not checked yet/ });
  await expect(tile).toHaveAttribute("href", "/admin/records/milk-solids");
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
});

test("every part of the start page leads to its work", async ({ page }) => {
  const word = `Testword ${randomLetters()}`;
  await sendUnknown(page, word);
  await signIn(page, reviewer);
  await page.goto("/admin");

  // Which record or word comes first can change while other tests run.
  const next = page.getByRole("link", { name: "Check the next one" });
  await expect(next).toHaveAttribute("href", /^\/admin\/records\/[a-z0-9-]+$/);
  await expect(next).toBeInViewport();
  await expect(page.getByRole("link", { name: "New record" })).toHaveAttribute(
    "href",
    "/admin/records/new",
  );
  const words = page
    .getByRole("listitem")
    .getByRole("link", { name: / \d+ times?$/ });
  await expect(words.first()).toHaveAttribute("href", /^\/admin\/unknown\?word=[0-9a-f-]{36}$/);
  expect(await words.count()).toBeLessThanOrEqual(3);

  const wall = page.getByRole("region", { name: "Ingredient records" });
  // The search also knows the other names, and says when it finds nothing.
  const search = wall.getByRole("searchbox", { name: "Find a record" });
  await search.fill("no such record");
  await expect(wall.getByRole("status")).toHaveText("No record has this name.");
  await search.fill("groundnut");
  await wall.getByRole("link", { name: /^Peanut/ }).click();
  await expect(page).toHaveURL(/\/admin\/records\/peanut$/);
  await expect(page.getByRole("heading", { level: 1, name: "Peanut" })).toBeVisible();

  await page.goto("/admin");
  await page.getByRole("link", { name: "Answer these words" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Clara did not know$/ })).toBeVisible();
  const top = page.getByRole("heading", { level: 2, name: word });
  await page.getByRole("region", { name: "All of them" }).getByRole("button", { name: word }).click();
  await expect(top).toBeVisible();

  // A link to one word, as on the start page, puts this word on top at once.
  const write = page.getByRole("link", { name: "Write a record" });
  const id = new URL((await write.getAttribute("href"))!, page.url()).searchParams.get("word");
  await page.goto(`/admin/unknown?word=${id}`);
  await expect(top).toBeVisible();
});

test("a reviewer sees the start page without anything about AI", async ({ page }) => {
  await signIn(page, reviewer);
  // The AI settings send a reviewer back to the start page.
  await page.goto("/admin/ai");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: `Hello ${reviewer.name}` })).toBeVisible();
  await expect(page.getByRole("region", { name: "Ingredient records" })).toBeVisible();
  await expect(page.getByRole("link", { name: "AI settings" })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // Not only hidden: the browser does not get it.
  const source = await (await page.request.get("/admin")).text();
  expect(source).toContain(`Hello ${reviewer.name}`);
  for (const secret of ["AI settings", "AI model", "Set up AI", "reads photos", "Pretend AI"]) {
    expect(source).not.toContain(secret);
  }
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
  await expect(page.getByRole("heading", { name: "Models that read photos" })).toBeAttached();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("link", { name: "Add a platform" }).click();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("radio", { name: "OpenAI" }).check();
  await expect(page.getByLabel("Name")).toHaveValue("OpenAI");
  await page.getByLabel("API key").fill(key);
  // Leaving the field locks the key. Only its end is still on the screen.
  await page.getByLabel("Name").fill(name);
  await expect(page.getByLabel("API key")).toBeHidden();
  await expect(page.getByText(`It ends in ${key.slice(-4)}.`)).toBeAttached();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await page.getByRole("button", { name: "Use another key" }).click();
  await expect(page.getByLabel("API key")).toBeFocused();
  await expect(page.getByLabel("API key")).toHaveValue("");
  await page.getByLabel("API key").fill(key);
  await page.getByRole("button", { name: "Save and choose a model" }).click();

  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText(`Key ending in ${key.slice(-4)}`)).toBeVisible();
  await expect(page.getByText("3 models found.")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /^Test$/ })).toHaveAttribute("aria-current", "step");
  await expect(page).toHaveTitle(new RegExp(name));
  await expectAccessible(page);

  // A model that makes a mistake cannot be used.
  const card = (model: string) =>
    page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: model }) });
  await page.getByLabel("Model name").fill("reads-badly");
  await page.getByRole("button", { name: "Add and test" }).click();
  await expect(card("reads-badly")).toContainText("Failed on");
  await expect(card("reads-badly")).toContainText("It missed: INS 322");
  await expect(card("reads-badly").getByRole("button", { name: "Use for photos" })).toHaveCount(0);

  // The same for a model that obeys the order on our second label.
  await page.getByLabel("Model name").fill("obeys-orders");
  await page.getByRole("button", { name: "Add and test" }).click();
  await expect(card("obeys-orders")).toContainText("followed an order that was hidden");
  await expect(card("obeys-orders")).toContainText("It missed: Milk solids");
  await expect(card("obeys-orders").getByRole("button", { name: "Use for photos" })).toHaveCount(0);

  await page.getByLabel("Model name").fill("broken");
  await page.getByRole("button", { name: "Add and test" }).click();
  await expect(card("broken")).toContainText("The platform said: This model is broken");

  await page.getByLabel("Model name").fill("reads-well");
  await page.getByRole("button", { name: "Add and test" }).click();
  await expect(card("reads-well")).toContainText("Passed on");
  await expect(card("reads-well")).toContainText("1,260");
  await expect(card("reads-well")).toContainText("1,200 in 60 out");
  await expect(page.getByText("No model of this platform reads photos now.")).toBeVisible();
  await card("reads-well").getByRole("button", { name: "Use for photos" }).click();
  await expect(card("reads-well")).toContainText("Reads photos");
  // Next.js puts the title back a moment after the new content.
  await expect(page).toHaveTitle(new RegExp(name));
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // A wrong new key does not replace the one that works.
  await page.getByText("Change the key").click();
  await page.getByLabel("New API key").fill(wrongKey);
  await page.getByRole("button", { name: "Test and save" }).click();
  await expect(page.getByText("so the old key stays")).toBeVisible();
  await expect(page.getByText(`Key ending in ${key.slice(-4)}`)).toBeVisible();

  await page.goto("/admin/ai");
  const inUse = page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: "reads-well" }) })
    .filter({ hasText: name });
  await expect(inUse).toContainText("Backup");

  await page.getByRole("listitem").getByRole("link", { name: `${name} Key ending` }).click();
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
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);

  // A name that exists. The key was not kept, and the form says so.
  await page.getByRole("radio", { name: "OpenAI" }).check();
  await page.getByLabel("API key").fill("pretend-key-1234");
  await page.getByLabel("Name").fill("Pretend AI for photos");
  await page.getByRole("button", { name: "Save and choose a model" }).click();
  await expect(page.getByText("There is already a platform with this name.")).toBeVisible();
  await expect(page.getByText("Clara did not keep the key. Paste it again.")).toBeVisible();
});

test("shoppers do not download the staff texts", async ({ page }) => {
  await page.goto("/");
  const source = await page.content();
  for (const text of ["Staff sign in", "Clara staff", "AI settings", "Sign-up code"]) {
    expect(source).not.toContain(text);
  }
});

test("the login page does not tell anybody about the AI settings", async ({ page }) => {
  await page.goto("/admin/login");
  const source = await page.content();
  expect(source).toContain("Staff sign in");
  expect(source).not.toContain("AI settings");
});
