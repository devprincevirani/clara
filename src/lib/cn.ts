import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * Our own size names from styles/tokens.css. Without this list the merge
 * cannot tell that "min-h-touch" and "min-h-14" set the same thing.
 * Add a name here when you add a spacing, text or radius token.
 */
const mergeClasses = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ["touch", "gutter"],
      text: ["body", "heading", "title", "display"],
      radius: ["control", "panel"],
    },
  },
});

/** Joins class names. When two classes conflict, the later one wins. */
export function cn(...inputs: ClassValue[]) {
  return mergeClasses(clsx(inputs));
}
