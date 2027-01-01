import { normalizeName } from "@/features/ingredients/normalize";

/**
 * FSSAI calls a sugar "added" when it is a monosaccharide or a disaccharide that
 * is put into the food (Labelling and Display Regulations, page 9). These are the
 * names that labels use for them.
 */
const sugars =
  /(?:^| )(?:sugar|glucose|dextrose|fructose|sucrose|maltose|lactose|galactose|jaggery|gur|khandsari|honey|molasses|treacle|(?:glucose|corn|maltose|malt|rice|invert|sugar|cane|golden|maple|agave|date|honey) syrup)(?: (?:powder|solids|crystals))?$/;

/** Only for a name that our records do not have. Never for an additive. */
export const isAddedSugarName = (name: string) => sugars.test(normalizeName(name));
