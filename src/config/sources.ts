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
    /** Each additive has a page of its own, so a source needs that address. */
    ownPages: true,
  },
  {
    publisher: "JECFA (FAO and WHO)",
    title: "Caramel colours, FAO JECFA Monographs 11 (2011)",
    url: "https://www.fao.org/fileadmin/user_upload/jecfa_additives/docs/monograph11/additive-102-m11.pdf",
  },
] as const;
