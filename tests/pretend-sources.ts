/**
 * Pretend pages of the official sources, in the form of the real ones. Tests read
 * them instead of the internet. The texts of FSSAI are a file, so those are real.
 */
const id = (number: number) => `00000000-0000-4000-8000-${String(number).padStart(12, "0")}`;

type Additive = { name: string; ins?: string; synonyms?: string; classes?: string[] };

const additives: Additive[] = [
  { name: "Sorbitol", ins: "420(i)", synonyms: "D-Glucitol, D-Sorbitol", classes: ["Sweetener", "Humectant"] },
  { name: "Sorbitol syrup", ins: "420(ii)", classes: ["Sweetener"] },
  { name: "Sodium carbonate", ins: "500(i)", classes: ["Acidity regulator"] },
  { name: "Sodium hydrogen carbonate", ins: "500(ii)", classes: ["Raising agent"] },
  { name: "Sodium benzoate", ins: "211", classes: ["Preservative"] },
  { name: "Sucralose (Trichlorogalactosucrose)", ins: "955", classes: ["Sweetener"] },
  { name: "STEVIOL GLYCOSIDES" },
  { name: "Steviol glycosides from Stevia", ins: "960a", classes: ["Sweetener"] },
  // The real list is long, and a short one counts as a page that has changed.
  ...Array.from({ length: 110 }, (_, place) => ({
    name: `Filler ${String.fromCharCode(97 + (place % 26), 97 + Math.floor(place / 26))}`,
    ins: String(2000 + place),
    classes: ["Thickener"],
  })),
];

const codex = "https://codex.fao.org/codex-texts/codex-online-databases/gsfa/food-additives-list";
const jecfa = "https://apps.who.int/food-additives-contaminants-jecfa-database";

const additiveList = additives
  .map(
    ({ name, ins }, place) =>
      `<li><a href="/details?additiveId=${id(place)}" class="link"> ${name} ${ins ? `<span class="ins"> (${ins}) </span>` : ""}</a></li>`,
  )
  .join("\n");

const additivePage = ({ name, synonyms = "", classes = [] }: Additive) => `<html><head><title>x</title></head>
  <body><nav><a href="/">Home</a></nav><main><h1>${name}</h1>
  <h3>Synonyms</h3><p>${synonyms}</p>
  <h3>Functional Classes</h3>${classes.map((name) => `<p>${name}</p>`).join("")}
  <p>Click here for more</p></main></body></html>`;

const evaluation = (name: string, ins: string, adi: string, comments = "") => `<html><body><main>
  <p>Print</p><h1>${name}</h1><h2>Overview</h2>
  <h3>Synonyms</h3><p>D-Glucitol; Sorbit</p><h3>INS</h3><p>${ins}</p>
  <h2>Evaluations</h2><p>Evaluation year: 2001</p><p>ADI: ${adi}</p>
  ${comments ? `<p>Comments: ${comments}</p>` : ""}<p>Meeting: 57</p>
  <p>Evaluation year: 1974</p><p>ADI: 0-999 mg/kg bw</p></main></body></html>`;

const evaluations = [
  { name: "D-Sorbitol", page: evaluation("D-SORBITOL", "420(i)", "NOT SPECIFIED") },
  { name: "Sodium benzoate", page: evaluation("SODIUM BENZOATE", "211", "0-20 mg/kg bw", "Group ADI for benzoates") },
  { name: "Sucralose", page: evaluation("SUCRALOSE", "955", "0-15 mg/kg bw") },
  { name: "Steviol glycosides", page: evaluation("STEVIOL GLYCOSIDES", "960", "0-4 mg/kg bw", "ADI expressed as steviol") },
];

/** Any name that starts like this has a page. Each browser test uses its own. */
export const pretendRoot = "Pretend root";

/** One sentence for each kind of fact. The pretend AI quotes them. */
export const rootSays = {
  what: "It is the dried root of a plant that grows near rivers.",
  why: "Cooks use it to give food a bitter taste.",
  avoid: "It is not recommended for children under 12 years of age.",
  effect: "Consuming more than 5 g in one day can cause headaches.",
  limit: "Most adults can have up to 3 g of it per day.",
};

const document = (title: string, slug: string, text: string) => `<document rank="0" url="https://medlineplus.gov/${slug}.html">
  <content name="title">&lt;span class="qt0"&gt;${title}&lt;/span&gt;</content>
  <content name="FullSummary">${text.replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</content></document>`;

function healthTopics(term: string) {
  const name = term.replaceAll('"', "");
  const found = name.startsWith(pretendRoot)
    ? [document(name, name.toLowerCase().replaceAll(" ", ""), `<p>${Object.values(rootSays).join("</p><p>")}</p>`)]
    : name.toLowerCase() === "lactose"
      ? [
          document("Lactose Intolerance", "lactoseintolerance", "<p>Lactose intolerance means you cannot digest foods with lactose in them. After eating them you may feel sick to your stomach.</p>"),
          document("Dairy Food", "dairy", "<p>Some foods have lactose.</p>"),
        ]
      : [];
  return `<?xml version="1.0"?><nlmSearchResult><list>${found.join("")}</list></nlmSearchResult>`;
}

const links = (base: string) =>
  Array.from({ length: 25 }, (_, place) => `<a href="${base}filler-${place}">Filler ${place}</a>`).join("");

const turmeric = `<main><h1>Turmeric</h1><p>Turmeric, a plant in the ginger family, is used as a spice.</p>
  <h2>Key References</h2><p>A study that says nothing to shoppers.</p></main>`;

/** The page at this address, or null when the real website would have none. */
export function pretendPage(address: string): string | null {
  const url = new URL(address);
  const page = `${url.origin}${url.pathname}`;
  if (page === codex) return additiveList;
  if (page === `${codex}/food-additive-details`) {
    const place = Number(url.searchParams.get("additiveId")?.split("-").at(-1));
    return additives[place] ? additivePage(additives[place]) : null;
  }
  if (page.startsWith(`${jecfa}/api/SearchChemical/ByPartialName/`)) {
    const asked = decodeURIComponent(url.pathname.split("/").at(-1)!);
    const rows = evaluations.flatMap(({ name }, place) =>
      name.toLowerCase().includes(asked) ? [{ Id: place + 1, Name: name }] : [],
    );
    return JSON.stringify(rows.length > 0 ? rows : [{ Id: 0, Name: "No results" }]);
  }
  if (page.startsWith(`${jecfa}/Home/Chemical/`)) {
    return evaluations[Number(url.pathname.split("/").at(-1)) - 1]?.page ?? null;
  }
  if (url.host === "wsearch.nlm.nih.gov") return healthTopics(url.searchParams.get("term") ?? "");
  if (page === "https://www.foodstandards.gov.au/sitemap.xml") {
    return Array.from({ length: 25 }, (_, place) => `<loc>https://www.foodstandards.gov.au/consumer/filler-${place}</loc>`).join("");
  }
  if (page === "https://www.efsa.europa.eu/en/topics") return links("/en/topics/topic/");
  if (page === "https://www.nccih.nih.gov/health/herbsataglance") {
    return `${links("/health/")}<a href="/health/turmeric">Turmeric</a>`;
  }
  return page === "https://www.nccih.nih.gov/health/turmeric" ? turmeric : null;
}
