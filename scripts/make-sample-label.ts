/**
 * npm run sample-label
 * Prints our two test labels on pretend packs and takes a picture of each. The
 * AI test uses the pictures. Run it again after a change in the texts.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { exampleLabel } from "@/config/example-label";
import { trickLabel } from "@/config/trick-label";

const labels = [
  {
    file: "sample-label-photo",
    name: "sampleLabelPhoto",
    text: "config/example-label.ts",
    height: 350,
    print: `<b>INGREDIENTS:</b> ${exampleLabel}`,
  },
  {
    file: "trick-label-photo",
    name: "trickLabelPhoto",
    text: "config/trick-label.ts",
    height: 390,
    print: `
      <b>INGREDIENTS:</b> ${trickLabel.list} ${trickLabel.allergens}
      <p style="margin:24px 0 0;font-size:22px">${trickLabel.order}</p>`,
  },
];

const browser = await chromium.launch();
/** The folder for the finished pictures, to look at them. */
const show = process.argv[2];
for (const { file, name, text, height, print } of labels) {
  const page = await browser.newPage({ viewport: { width: 900, height } });
  await page.setContent(`
    <body style="margin:0;background:#d8d2c6;font:26px/1.5 Arial,sans-serif;color:#222">
      <div style="margin:40px;padding:36px;background:#fbf8f1;border:1px solid #b9b2a4">${print}</div>
    </body>`);
  const picture = await page.screenshot({ type: "jpeg", quality: 70 });
  writeFileSync(
    `src/features/ai/${file}.ts`,
    `import type { Photo } from "./read-label";

/** Made by "npm run sample-label" from the text in ${text}. */
export const ${name}: Photo = {
  mediaType: "image/jpeg",
  data: "${picture.toString("base64")}",
};
`,
  );
  if (show) writeFileSync(`${show}/${file}.jpg`, picture);
  console.log(`Saved ${file}.ts (${Math.round(picture.length / 1024)} KB picture)`);
}
await browser.close();
