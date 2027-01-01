import type { LookupPlaceId } from "@/config/lookup-places";
import type { FactSource } from "../result";

/** A piece of an official text that names the ingredient. */
export type Passage = {
  place: LookupPlaceId;
  source: FactSource;
  text: string;
  /**
   * True when the whole page is about this ingredient. On any other page a
   * sentence counts only when it names the ingredient itself.
   */
  isOnlyAbout: boolean;
};
