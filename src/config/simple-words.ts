/**
 * Hard words of official texts, and how Clara says them. The AI gets the ones that
 * are in the texts of an ingredient, so every record uses the same simple words.
 */
export const simpleWords: [hard: RegExp, simple: string][] = [
  [/\bphenylketonurics?\b/i, "people with PKU, an illness from birth"],
  [/\bphenylketonuria\b/i, "PKU, an illness from birth"],
  [/\blactating\b/i, "breastfeeding"],
  [/\bpost-?menopausal\b/i, "after the menopause (when the monthly periods have stopped)"],
  [/\bseizures?\b/i, "fits"],
  [/\blaxative\b/i, "it can make you need the toilet more"],
  [/\bdiarrho?ea\b/i, "loose motions"],
  [/\bconstipation\b/i, "trouble emptying the bowels"],
  [/\bnausea\b/i, "feeling sick"],
  [/\bvomiting\b/i, "throwing up"],
  [/\bacid reflux\b/i, "sour juice that comes up from the stomach"],
  [/\bhives\b/i, "an itchy rash"],
  [/\bbioavailab\w*\b/i, "easy for the body to take in"],
  [/\bbloating\b/i, "a swollen belly"],
  [/\bflatulence\b/i, "gas in the belly"],
  [/\binsomnia\b/i, "trouble sleeping"],
  [/\bdehydration\b/i, "too little water in the body"],
  [/\bdiuretic\b/i, "it can make you pass more urine"],
  [/\banxiety\b/i, "strong worry or fear"],
  [/\bGERD\b/, "heartburn that comes back often"],
  [/\barrhythmia\b/i, "a heartbeat that is not regular"],
  [/\bhypertension\b/i, "high blood pressure"],
  [/\bhypotension\b/i, "low blood pressure"],
  [/\bgastrointestinal\b/i, "of the stomach and the bowels"],
  [/\bcentral nervous system\b/i, "the brain and the nerves"],
  [/\bplacenta\b/i, "the part of the body that feeds the baby in the womb"],
  [/\b(?:hepatic|hepatotoxic\w*)\b/i, "of the liver"],
  [/\brenal\b/i, "of the kidneys"],
  [/\bcarcinogen\w*\b/i, "it can cause cancer"],
  [/\bgenotoxic\w*\b/i, "it can damage the genes (the building plan of the body)"],
  [/\b(?:di|mono)saccharides?(?: sugars?)?\b/i, "sugar"],
  [/\bpolyols?\b/i, "sugar alcohols (sweeteners made from sugar)"],
  [/\b(?:absorption|absorbs?)\b/i, "how much of it the body takes in"],
  [/\b(?:health ?care provider|physician)s?\b/i, "doctor"],
  [/\bcrystalline\b/i, "crystal-like"],
  [/\bhydroly[sz]\w*\b/i, "broken into smaller parts"],
  [/\bmetaboli\w*\b/i, "how the body uses it"],
  [/\bconsum(?:e|ed|ing|ption)\b/i, "eat or drink"],
  [/\bhumectant\b/i, "it keeps food moist"],
  [/\bsequestrant\b/i, "it binds metals, so that food keeps longer"],
  [/\bemulsifier\b/i, "it helps oil and water to stay mixed"],
  [/\bstabili[sz]er\b/i, "it keeps food evenly mixed"],
  [/\bbulking agent\b/i, "it makes food larger without much energy"],
  [/\bflavou?r enhancer\b/i, "it makes the taste stronger"],
  [/\bacidity regulator\b/i, "it controls how sour food is"],
  [/\banticaking agent\b/i, "it stops powder from sticking together"],
  [/\bglazing agent\b/i, "it gives food a shiny surface"],
];

/** The hard words that are in a text. */
export const hardWordsIn = (text: string) =>
  simpleWords.flatMap(([hard, simple]) => {
    const word = text.match(hard)?.[0];
    return word ? [{ word: word.toLowerCase(), simple }] : [];
  });
