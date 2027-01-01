import { randomUUID } from "node:crypto";
import type { Transaction } from "@/lib/prisma-client";

/** The part of the address that names a record, for example "soy-lecithin". */
export function toSlug(name: string) {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  // "new" is the address of the empty form, and Hindi names have no Latin letter.
  return !slug || slug === "new" ? `record-${randomUUID().slice(0, 8)}` : slug;
}

/** The wanted slug, or the first free one behind it, such as "salt-2". */
export async function freeSlug(tx: Transaction, wanted: string) {
  const used = await tx.ingredient.findMany({
    where: { slug: { startsWith: wanted } },
    select: { slug: true },
  });
  const slugs = new Set(used.map(({ slug }) => slug));
  if (!slugs.has(wanted)) return wanted;
  for (let number = 2; ; number++) {
    if (!slugs.has(`${wanted}-${number}`)) return `${wanted}-${number}`;
  }
}
