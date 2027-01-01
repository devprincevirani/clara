/**
 * Reads the official FSSAI documents and saves their text, page by page, so that
 * Clara can search them in a moment and link to the right page:
 * npm run fssai
 * Run it again when FSSAI has a new version. The list of chapters is on
 * https://www.fssai.gov.in/food-law/regulations/compendium/food-products-standards
 */
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { setTimeout } from "node:timers/promises";
import { extractText, getDocumentProxy } from "unpdf";
import { officialSources } from "@/config/sources";

const standards =
  "https://fssai.gov.in/docs/food-law/regulations/compendium/food-products-standards";
const chapter = (number: string, name: string, file: string) => ({
  title: `Food Products Standards, Chapter ${number}: ${name}`,
  url: `${standards}/${encodeURIComponent(file).replaceAll("(", "%28").replaceAll(")", "%29")}.pdf`,
});

const documents = [
  { title: officialSources[0].title, url: officialSources[0].url },
  chapter("2.1", "Dairy products", "Chapter 2_1_Dairy_products_and_analogues"),
  chapter("2.2", "Fats and oils", "Chapter 2_2_Fats_oils and fat emulsions"),
  chapter("2.3", "Fruit and vegetables", "Chapter 2_3_Fruit_Vegetable_products"),
  chapter("2.4", "Cereals", "Chapter 2_4_Cereals_and_Cereal_products"),
  chapter("2.5", "Meat", "Chapter 2_5_Meat and Meat products(1)"),
  chapter("2.6", "Fish", "Chapter 2_6_Fish_and_Fish_products"),
  chapter("2.7", "Sweets", "Chapter 2_7 (Sweets and Confectionary)"),
  chapter("2.8", "Sweetening agents and honey", "Chapter 2_8 (Sweetening agents including Honey)"),
  chapter("2.9", "Salt and spices", "Chapter 2_9_Salt_Spices_Condiments and related products"),
  chapter("2.10", "Drinks", "Chapter 2_10_BEVERAGES_Other than Dairy and Fruits Vegetables based"),
  // Chapter 2.11: the link on the page of FSSAI led nowhere on 1 January 2027.
  chapter("2.14", "Gluten-free food", "15_ Chapter 2_14 (Gluten free food)"),
  chapter("2.16", "Hemp seeds", "17_ Chapter 2_16 (Hemp seeds and seed products)"),
  chapter("3", "Substances added to food", "Chapter 3_Substances added to food(1)"),
];

const folder = new URL("../node_modules/.cache/fssai/", import.meta.url);

/**
 * Asks for one document at a time and waits in between, because FSSAI refuses a
 * visitor who asks fast. A document from the last hour is not loaded again, so
 * after an error you can start the script once more.
 */
async function load(url: string, name: string) {
  const file = new URL(name, folder);
  const saved = await stat(file).catch(() => null);
  if (saved && Date.now() - saved.mtimeMs < 3_600_000) return readFile(file);

  for (let attempt = 1; ; attempt++) {
    await setTimeout(attempt * 5000);
    const response = await fetch(url).catch(() => null);
    if (response?.ok) {
      const data = Buffer.from(await response.arrayBuffer());
      await writeFile(file, data);
      return data;
    }
    const problem = response?.status ?? "no answer";
    if (response?.status === 404 || attempt === 6) throw new Error(`${problem}: ${url}`);
    console.log(`Waiting (${problem}): ${url}`);
  }
}

await mkdir(folder, { recursive: true });
const pages: { document: number; page: number; text: string }[] = [];
for (const [document, { title, url }] of documents.entries()) {
  const pdf = await getDocumentProxy(new Uint8Array(await load(url, `${document}.pdf`)), {
    verbosity: 0,
  });
  const { text } = await extractText(pdf, { mergePages: false });
  text.forEach((raw, place) => {
    const words = raw.replace(/\s+/g, " ").trim();
    // A page with almost no text is a picture or a title.
    if (words.length > 80) pages.push({ document, page: place + 1, text: words });
  });
  console.log(`${text.length} pages: ${title}`);
}

const file = new URL("../src/features/ingredients/find/places/fssai-pages.json", import.meta.url);
await writeFile(file, JSON.stringify({ documents, pages }, null, 1) + "\n");
console.log(`Saved ${pages.length} pages.`);
