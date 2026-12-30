/**
 * npm run sample-label
 * Prints the example label on a pretend pack and takes a picture of it. The AI
 * test uses the picture. Run it again after a change in example-label.ts.
 */
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
import { exampleLabel } from "@/config/example-label";

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 350 } });
await page.setContent(`
  <body style="margin:0;background:#d8d2c6;font:26px/1.5 Arial,sans-serif;color:#222">
    <div style="margin:40px;padding:36px;background:#fbf8f1;border:1px solid #b9b2a4">
      <b>INGREDIENTS:</b> ${exampleLabel}
    </div>
  </body>`);
const picture = await page.screenshot({ type: "jpeg", quality: 70 });
await browser.close();

const file = "src/features/ai/sample-label-photo.ts";
writeFileSync(
  file,
  `import type { Photo } from "./read-label";

/** Made by "npm run sample-label" from the text in config/example-label.ts. */
export const sampleLabelPhoto: Photo = {
  mediaType: "image/jpeg",
  data: "${picture.toString("base64")}",
};
`,
);
writeFileSync(process.argv[2] ?? "/dev/null", picture);
console.log(`Saved ${file} (${Math.round(picture.length / 1024)} KB picture)`);
