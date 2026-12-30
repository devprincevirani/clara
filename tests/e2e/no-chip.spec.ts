import { expect, test } from "@playwright/test";

// A browser that really draws with the processor, as on a computer without a
// graphics chip.
test.use({ launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } });

test("without a graphics chip the photo stays and the 3D code never loads", async ({
  page,
}) => {
  const files: string[] = [];
  page.on("request", (request) => files.push(request.url()));
  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.getByRole("img", { name: "A croissant" })).toBeVisible();
  expect(files.filter((file) => file.includes("/croissant/still"))).toHaveLength(1);
  expect(files.filter((file) => file.includes("croissant.gltf"))).toEqual([]);

  await page.getByRole("button", { name: "Type the list" }).click();
  await expect(page.getByRole("textbox", { name: "Ingredient list" })).toBeFocused();
});
