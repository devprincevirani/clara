import {
  additiveClasses,
  classPrefixes,
  otherClassNames,
  type AdditiveClass,
} from "@/config/additive-classes";
import { normalizeName } from "./normalize";

const classByName = new Map<string, AdditiveClass>(
  additiveClasses.flatMap((slug) =>
    [slug.replaceAll("-", " "), ...(otherClassNames[slug] ?? [])].flatMap(
      (name) =>
        [name, `${name}s`].map((form): [string, AdditiveClass] => [form, slug]),
    ),
  ),
);

/**
 * Tells whether a name is only the job of an additive, such as "Emulsifiers"
 * or "Permitted natural colour". The ingredient itself then follows it.
 */
export function findClassHeading(name: string): AdditiveClass | null {
  let rest = normalizeName(name);

  for (;;) {
    const found = classByName.get(rest);
    if (found) return found;

    const prefix = classPrefixes.find((word) => rest.startsWith(`${word} `));
    if (!prefix) return null;
    rest = rest.slice(prefix.length + 1);
  }
}
