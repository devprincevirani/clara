/**
 * The official documents behind our records, for the home page. A test checks
 * that every document used by the starting ingredients is in this list.
 */
export const officialSources = [
  {
    publisher: "FSSAI",
    title:
      "Food Safety and Standards (Labelling and Display) Regulations, 2020, Version IX (04.12.2026)",
    url: "https://www.fssai.gov.in/docs/food-law/regulations/Comp_Labelling_Display_Version_IX_04_12_2026.pdf",
  },
  {
    publisher: "Codex Alimentarius (FAO and WHO)",
    title: "General Standard for Food Additives database",
    url: "https://codex.fao.org/codex-texts/codex-online-databases/gsfa/food-additives-list",
  },
] as const;
