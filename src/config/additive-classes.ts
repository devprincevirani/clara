/**
 * The jobs an additive can have: the 27 functional classes of the Codex
 * numbering system (CXG 36-1989).
 */
export const additiveClasses = [
  "acidity-regulator",
  "anticaking-agent",
  "antifoaming-agent",
  "antioxidant",
  "bleaching-agent",
  "bulking-agent",
  "carbonating-agent",
  "carrier",
  "colour",
  "colour-retention-agent",
  "emulsifier",
  "emulsifying-salt",
  "firming-agent",
  "flavour-enhancer",
  "flour-treatment-agent",
  "foaming-agent",
  "gelling-agent",
  "glazing-agent",
  "humectant",
  "packaging-gas",
  "preservative",
  "propellant",
  "raising-agent",
  "sequestrant",
  "stabilizer",
  "sweetener",
  "thickener",
] as const;

export type AdditiveClass = (typeof additiveClasses)[number];

/** Other ways labels write a class. Plurals and "-ing agent" need no entry. */
export const otherClassNames: Partial<Record<AdditiveClass, string[]>> = {
  "acidity-regulator": ["acid regulator", "acidity regulating agent", "acidulant"],
  "anticaking-agent": ["anti caking agent"],
  "antifoaming-agent": ["anti foaming agent"],
  antioxidant: ["anti oxidant"],
  colour: ["color", "colouring", "coloring", "food colour", "food color"],
  "colour-retention-agent": ["color retention agent"],
  emulsifier: ["emulsifying agent"],
  "flavour-enhancer": ["flavor enhancer"],
  "flour-treatment-agent": ["dough conditioner", "flour improver", "improver"],
  "raising-agent": ["leavening agent"],
  stabilizer: ["stabiliser", "stabilizing agent", "stabilising agent"],
  sweetener: ["sweetening agent"],
  thickener: ["thickening agent"],
};

/** Words labels put before a class, as in "permitted synthetic food colour". */
export const classPrefixes = [
  "added",
  "artificial",
  "class i",
  "class ii",
  "contains",
  "natural",
  "nature identical",
  "permitted",
  "synthetic",
];
