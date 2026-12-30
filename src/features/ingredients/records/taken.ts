import type { Database, Transaction } from "@/lib/prisma-client";
import { buildIngredientIndex } from "../match";
import { recordAliases, type IngredientRecord } from "../record";
import { loadIngredientIndex } from "../repository";

/** A name or number that already leads to another record, called "by". */
export type Taken = {
  status: "taken";
  what: "name" | "number";
  value: string;
  by: string;
};

/**
 * One name belongs to one record. Two records for one name could hide an
 * allergen. Reads all names once, and then answers for any record.
 */
export async function findTaken(db: Database | Transaction) {
  const { byName, byNumber } = await loadIngredientIndex(db);

  return (
    record: Pick<IngredientRecord, "slug" | "name" | "insNumber" | "aliases">,
    /** The record itself, when it is already stored. */
    ownId: string | null,
  ): Taken | null => {
    const aliases = recordAliases(record);
    for (const { alias, normalized } of aliases) {
      const other = byName.get(normalized);
      if (other && other.id !== ownId) {
        return { status: "taken", what: "name", value: alias, by: other.name };
      }
    }
    // A name such as "INS 322" is a number too.
    const { slug, name, insNumber = null } = record;
    const own = buildIngredientIndex([
      { id: "", slug, name, insNumber, allergens: [], variantOfId: null, aliases },
    ]);
    for (const number of own.byNumber.keys()) {
      const other = byNumber.get(number);
      if (other && other.id !== ownId) {
        return { status: "taken", what: "number", value: number, by: other.name };
      }
    }
    return null;
  };
}
