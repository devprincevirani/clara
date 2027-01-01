import { expect, test } from "@playwright/test";
import { createPrismaClient } from "@/lib/prisma-client";
import { testDatabaseUrl } from "../db/test-database-url";
import { expectAccessible, expectNoSidewaysScroll, ingredient, section } from "./helpers";

// Runs after all other tests, because it switches every AI model off.
test("without an AI model a list can still be typed", async ({ page }) => {
  const db = createPrismaClient(testDatabaseUrl());
  await db.aiRoute.deleteMany();
  await db.$disconnect();

  // Our code arrives late, as on a slow phone. What is typed must stay.
  let release = () => {};
  const ready = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/*.js*", async (route) => {
    await ready;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });

  await expect(page.getByText("Photo reading is not available right now.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose a photo" })).toHaveCount(0);
  const submit = page.getByRole("button", { name: "Explain these ingredients" });
  await page.getByRole("textbox", { name: "Ingredient list" }).fill("Salt, Pretend root alone");
  await expect(submit).toBeDisabled();
  release();
  await expect(submit).toBeEnabled();
  await expectNoSidewaysScroll(page);
  await expectAccessible(page);
  await submit.click();

  await expect(section(page, "The full list")).toContainText("Salt");
  // Nobody could write about it, so Clara does not look it up.
  await expect(ingredient(page, "Pretend root alone")).toContainText("Not enough information");
  await expect(page.getByText("in official sources.")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Scan another label" })).toHaveCount(0);
  await expectAccessible(page);
});
