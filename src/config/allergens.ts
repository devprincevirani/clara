import type { AllergenGroup } from "@/generated/prisma/enums";

type AllergenWords = {
  /** Found also inside a longer word: "wheat" finds "Wholewheat". */
  anywhere: string[];
  /** Found only as a full word, so "egg" does not find "eggplant". */
  whole: string[];
  /** Names that contain such a word but are something else. */
  except: string[];
};

/**
 * The 8 groups that FSSAI Regulation 5(14) requires on a label, and the words
 * that name them. Clara looks for these words in every ingredient, also in
 * ingredients that are not in the database.
 */
export const allergenWords: Record<AllergenGroup, AllergenWords> = {
  GLUTEN_CEREAL: {
    anywhere: ["wheat", "barley", "gluten", "semolina"],
    whole: ["rye", "oat", "oatmeal", "spelt", "malt", "maida", "atta", "suji", "sooji"],
    except: ["buckwheat"],
  },
  CRUSTACEAN: {
    anywhere: ["crustacean", "prawn", "shrimp", "lobster", "crayfish"],
    whole: ["crab"],
    except: [],
  },
  MILK: {
    anywhere: ["milk", "cheese", "casein", "whey", "yoghurt", "yogurt", "paneer"],
    whole: ["butter", "cream", "curd", "lactose", "ghee", "khoa", "khoya", "mawa"],
    except: [
      "almond milk", "coconut milk", "oat milk", "rice milk", "soy milk",
      "soya milk", "cocoa butter", "peanut butter", "shea butter",
      "cream of tartar",
    ],
  },
  EGG: { anywhere: ["albumen"], whole: ["egg"], except: [] },
  FISH: {
    anywhere: ["anchov", "salmon"],
    whole: ["fish", "tuna"],
    except: [],
  },
  NUT: {
    anywhere: [
      "peanut", "groundnut", "almond", "cashew", "walnut", "pistachio",
      "hazelnut", "macadamia",
    ],
    whole: ["nut", "pecan", "badam", "kaju", "pista"],
    except: ["areca nut", "betel nut", "cola nut", "kola nut"],
  },
  SOY: { anywhere: ["soya", "soybean"], whole: ["soy", "tofu"], except: [] },
  SULPHITE: {
    anywhere: ["sulphite", "sulfite"],
    whole: ["sulphur dioxide", "sulfur dioxide"],
    except: ["sulphite ammonia caramel", "sulfite ammonia caramel"],
  },
};
