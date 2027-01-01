import { expect, test } from "@playwright/test";
import { contact } from "@/config/contact";
import { expectAccessible, expectNoSidewaysScroll } from "./helpers";

for (const [link, address, title] of [
  ["How Clara works", "/about", "How Clara works"],
  ["Privacy", "/privacy", "Your privacy"],
  ["Terms", "/terms", "Using Clara"],
] as const) {
  test(`every page leads to '${link}'`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("contentinfo").getByRole("link", { name: link }).click();
    await expect(page).toHaveURL(new RegExp(`${address}$`));
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page).toHaveTitle(new RegExp(title));
    await expect(page.getByRole("main").getByRole("link", { name: contact.email })).toHaveAttribute(
      "href",
      `mailto:${contact.email}`,
    );
    await expectNoSidewaysScroll(page);
    await expectAccessible(page);
  });
}

test("the privacy page says what happens to a photo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "More about privacy" }).click();
  const main = page.getByRole("main");
  // The company and the number come from the settings of the staff.
  await expect(main).toContainText("from there to OpenAI, which copies the words.");
  await expect(main).toContainText("We do not save the photo.");
  await expect(main).toContainText(/each visitor can send \d+ photos? a day/);
  await expect(main).not.toContainText("to improve its products");

  await main.getByRole("link", { name: "Counting photos" }).click();
  await expect(page.getByRole("heading", { name: "Counting photos" })).toBeInViewport();
});

test("the About page counts the records honestly", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("main")).toContainText(
    /Clara explains \d+ ingredients today\. A person has checked \d+ of them\./,
  );
});

test("a login from another web address does not blame the password", async ({ page }) => {
  await page.route("**/api/auth/sign-in/email", (route) =>
    route.fulfill({ status: 403, json: { code: "INVALID_ORIGIN" } }),
  );
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("somebody@clara.example");
  await page.getByLabel("Password", { exact: true }).fill("a long pretend password");
  await page.getByRole("button", { name: "Sign in" }).click();
  const problem = page.locator("form").getByRole("alert");
  await expect(problem).toContainText("web address");
  await expect(problem).not.toContainText("not correct");
  await expect(problem.getByRole("link")).toHaveAttribute("href", /^http/);
  await expectAccessible(page);
});
